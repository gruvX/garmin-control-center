#![windows_subsystem = "windows"]
mod desktop;
mod device;
mod engine;
mod fit;
mod mark;
mod profile;
mod store;
mod studio;
#[cfg(test)]
mod tests;
mod vault;
mod wpd;
use engine::{Action, Engine};
use serde_json::json;
use std::{path::PathBuf, sync::mpsc};
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    window::WindowBuilder,
};
use wry::{WebContext, WebViewBuilder};

enum Message {
    Input(String),
    Reply(String),
    Presence,
    Timeout,
}

fn main() {
    let args: Vec<_> = std::env::args().skip(1).collect();
    if args.iter().any(|a| a == "--selftest") {
        std::process::exit(if Engine::default().verify().is_ok() {
            0
        } else {
            1
        });
    }
    let smoke = args.iter().any(|a| a == "--ui-test");
    let editor = !smoke && args.iter().any(|a| a == "--studio");
    let demo = smoke || editor || args.iter().any(|a| a == "--demo");
    let dir = PathBuf::from(std::env::var_os("LOCALAPPDATA").unwrap())
        .join("GarminControlCenter")
        .join("WristQuay");
    std::fs::create_dir_all(&dir).expect("Cannot open local app directory");
    let _guard = std::fs::File::options()
        .create(true)
        .truncate(false)
        .write(true)
        .open(dir.join(if smoke { "test.lock" } else { "app.lock" }))
        .unwrap();
    if _guard.try_lock().is_err() {
        return;
    }
    let events = EventLoopBuilder::<Message>::with_user_event().build();
    let window = WindowBuilder::new()
        .with_title("WristQuay")
        .with_window_icon(tao::window::Icon::from_rgba(mark::mark(64), 64, 64).ok())
        .with_visible(false)
        .with_inner_size(LogicalSize::new(1220., 815.))
        .with_min_inner_size(LogicalSize::new(900., 620.))
        .build(&events)
        .expect("Windows desktop required");
    let (sender, receiver) = mpsc::channel::<String>();
    if !smoke {
        let proxy = events.create_proxy();
        std::thread::spawn(move || {
            let _com = wpd::Apartment::init();
            let mut last = wpd::presence().ok();
            loop {
                std::thread::sleep(std::time::Duration::from_secs(3));
                let Ok(current) = wpd::presence() else {
                    continue;
                };
                if last.as_ref().is_some_and(|p| p != &current)
                    && proxy.send_event(Message::Presence).is_err()
                {
                    break;
                }
                last = Some(current);
            }
        });
    }
    let replies = events.create_proxy();
    std::thread::spawn(move || {
        let _com = wpd::Apartment::init();
        let mut engine = Engine::start(args.iter().any(|a| a == "--experimental-profiles"));
        for input in receiver {
            let result = serde_json::from_str::<Action>(&input)
                .map_err(|_| "blocked")
                .and_then(|a| engine.dispatch(a))
                .unwrap_or_else(|e| json!({"error":e}));
            if replies
                .send_event(Message::Reply(result.to_string()))
                .is_err()
            {
                break;
            }
        }
    });
    let requests = events.create_proxy();
    if smoke {
        let quit = events.create_proxy();
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_secs(30));
            let _ = quit.send_event(Message::Timeout);
        });
    }
    use base64::{Engine as _, engine::general_purpose::STANDARD};
    let studio = include_str!("../ui/studio.js")
        .replace("/*DESIGNER*/", include_str!("../ui/designer.js"))
        .replace("/*MOVEMENT*/", include_str!("../ui/movement.js"))
        .replace(
            "__GLYPHS__",
            &include_str!("../face/digits.json").replace(['\n', '\r'], ""),
        )
        .replace(
            "__ALPINE__",
            &STANDARD.encode(include_bytes!("../ui/alpine.jpg")),
        );
    let html = include_str!("../ui/index.html")
        .replace(
            "/*STYLES*/",
            concat!(
                include_str!("../ui/style.css"),
                "\n",
                include_str!("../ui/studio.css"),
                "\n",
                include_str!("../ui/designer.css"),
                "\n",
                include_str!("../ui/deck.css")
            ),
        )
        .replace(
            "/*SCRIPT*/",
            &include_str!("../ui/app.js")
                .replace("/*STUDIO*/", &studio)
                .replace("/*DECK*/", include_str!("../ui/deck.js")),
        );
    let mut context = WebContext::new(Some(dir.join("WebView")));
    // WebView2 represents the one embedded document as a data URL on Windows.
    // Once loaded, reject every navigation, including links, reloads and popups.
    let loaded = std::cell::Cell::new(false);
    let web = WebViewBuilder::new_with_web_context(&mut context)
        .with_devtools(false)
        .with_incognito(true)
        .with_navigation_handler(move |url| {
            (url == "about:blank" || url.starts_with("data:text/html;charset=utf-8;base64,"))
                && !loaded.replace(true)
        })
        .with_new_window_req_handler(|_, _| wry::NewWindowResponse::Deny)
        .with_ipc_handler(move |req| {
            let body = req.body();
            let studio = body.starts_with(r#"{"cmd":"studio"#);
            if body.len() < 8192 || (studio && body.len() <= 18_000_000) {
                let _ = requests.send_event(Message::Input(req.body().clone()));
            }
        })
        .with_initialization_script(format!(
            "window.openStudio={editor};window.startDemo={demo};window.checkUI={smoke};"
        ))
        .with_html(html)
        .build(&window)
        .expect("Microsoft Edge WebView2 Runtime required");
    if !smoke {
        window.set_visible(true)
    }
    let mut busy = false;
    events.run(move |event, _, flow| {
        *flow = ControlFlow::Wait;
        match event {
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } if !busy => *flow = ControlFlow::Exit,
            Event::UserEvent(Message::Input(s)) if smoke && s == "rendered" => {
                std::process::exit(0)
            }
            Event::UserEvent(Message::Input(s)) if !busy => {
                busy = sender.send(s).is_ok();
            }
            Event::UserEvent(Message::Reply(data)) => {
                busy = false;
                let _ = web.evaluate_script(&format!("window.receive({data})"));
            }
            Event::UserEvent(Message::Presence) => {
                let _ = web.evaluate_script("window.usbChanged?.()");
            }
            Event::UserEvent(Message::Timeout) => std::process::exit(2),
            _ => {}
        }
    });
}
