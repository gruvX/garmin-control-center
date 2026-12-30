// WristQuay Studio • generated source. Edit a copy to keep manual changes.
using Toybox.Application;
using Toybox.WatchUi;
using Toybox.Graphics as G;
using Toybox.System;
using Toybox.Math as M;
using Toybox.ActivityMonitor;
using Toybox.SensorHistory;
using Toybox.Time;
using Toybox.Time.Gregorian;

class StudioApp extends Application.AppBase {
    function initialize() { AppBase.initialize(); }
    function getInitialView() { return [new StudioFace()]; }
}

class StudioFace extends WatchUi.WatchFace {
    const accent = 0x@COLOR@;
    const inkColor = 0x@INK@;
    const cardStyle = @CARDS@;
    const zoom = @SCALE@ / 100.0;
    var xs = @XS@;
    var ys = @YS@;
    var shown = @SHOW@;
    var shapes = @GLYPHS@;
    var plate;

    const dim = 0x@DIM@;
    const style = @LAYOUT@;
    const sleepStyle = @AOD@;
    const rim = @SECONDS@;
    const thickness = @WIDTH@;
    const twelve = @HOUR12@;
    const tinted = @TINT@;
    const dayFirst = @DAYFIRST@;
    var metrics = @SLOTS@;
    var masks = [63,6,91,79,102,109,125,7,127,111];
    var names = ["BPM","STEPS","BAT %","KCAL","KM","UP","MSG","GOAL %"];
    var sleeping = false;
    var scale = 1.0;
    var dx = 0;
    var dy = 0;
    var ctx;
    var last = -1;
    var values = ["--","--","--","--","--","--","--","--"];
    var ticks = [];

    function initialize() {
        WatchFace.initialize();
        plate = @PHOTO@;
        for (var i=0; i<60; i++) {
            var a = i * 0.104719755;
            var x = M.sin(a);
            var y = -M.cos(a);
            var r = (i%5==0) ? 203 : 212;
            ticks.add([233+x*r,233+y*r,233+x*224,233+y*224]);
        }
    }
    function onEnterSleep() { sleeping=true; }
    function onExitSleep() { sleeping=false; last=-1; }
    function px(x) { return (x*scale+0.5).toNumber(); }
    function color(c) { ctx.setColor(c,G.COLOR_TRANSPARENT); }
    function line(x,y,a,b,w,c) {
        color(c);
        ctx.setPenWidth(px(w)>0 ? px(w) : 1);
        ctx.drawLine(px(x)+dx,px(y)+dy,px(a)+dx,px(b)+dy);
    }
    function circ(x,y,r,c) {
        color(c);
        ctx.fillCircle(px(x)+dx,px(y)+dy,px(r));
    }
    function box(x,y,w,h,r,c) {
        color(c);
        ctx.fillRoundedRectangle(px(x)+dx,px(y)+dy,px(w),px(h),px(r));
    }
    function label(x,y,s,c,font) {
        color(c);
        ctx.drawText(px(x)+dx,px(y)+dy-ctx.getFontHeight(font)/2,font,s,G.TEXT_JUSTIFY_CENTER);
    }
    function digit(x,y,n,z,c) {
        var mask = masks[n];
        var w = sleeping ? 2 : (thickness*z).toNumber();
        if(shapes!=null) {
            var path=shapes[n];
            color(c);
            var pen=px(w);
            ctx.setPenWidth(pen>0 ? pen : 1);
            var x0=px(x+path[0]*z)+dx;
            var y0=px(y+path[1]*z)+dy;
            for(var k=2;k<path.size();k+=2) {
                var x1=px(x+path[k]*z)+dx;
                var y1=px(y+path[k+1]*z)+dy;
                ctx.drawLine(x0,y0,x1,y1);
                x0=x1;
                y0=y1;
            }
            return;
        }
        var a=x+5*z;
        var b=x+63*z;
        var mid=y+56*z;
        var bottom=y+112*z;
        var g=(thickness*0.52+2)*z;
        if ((mask&1)!=0) {line(a+g,y,b-g,y,w,c);}
        if ((mask&2)!=0) {line(b,y+g,b,mid-g,w,c);}
        if ((mask&4)!=0) {line(b,mid+g,b,bottom-g,w,c);}
        if ((mask&8)!=0) {line(a+g,bottom,b-g,bottom,w,c);}
        if ((mask&16)!=0) {line(a,mid+g,a,bottom-g,w,c);}
        if ((mask&32)!=0) {line(a,y+g,a,mid-g,w,c);}
        if ((mask&64)!=0) {line(a+g,mid,b-g,mid,w,c);}
    }
    function pair(x,y,n,z,c) {
        digit(x,y,(n/10).toNumber(),z,c);
        digit(x+84*z,y,n%10,z,c);
    }
    function hand(pos,len,w,c) {
        var t = pos*0.104719755;
        line(xs[0],ys[0],xs[0]+M.sin(t)*len*zoom,ys[0]-M.cos(t)*len*zoom,sleeping?w:w*zoom,c);
    }
    function sample() {
        for (var index=0; index<values.size(); index++) {values[index]="--";}
        var info = ActivityMonitor.getInfo();
        var stats = System.getSystemStats();
        values[2]=stats.battery.toNumber().toString();
        if (info!=null) {
            if (info.steps!=null) {
                values[1]=info.steps.toString();
                if (info.stepGoal!=null && info.stepGoal>0) {
                    values[7]=(info.steps*100/info.stepGoal).toNumber().toString();
                }
            }
            if (info.calories!=null) {values[3]=info.calories.toString();}
            if (info.distance!=null) {values[4]=(info.distance/100000.0).format("%.1f");}
            if (info has :floorsClimbed && info.floorsClimbed!=null) {values[5]=info.floorsClimbed.toString();}
        }
        var settings=System.getDeviceSettings();
        if (settings has :notificationCount && settings.notificationCount!=null) {
            values[6]=settings.notificationCount.toString();
        }
        if (Toybox has :SensorHistory && SensorHistory has :getHeartRateHistory) {
            var history=SensorHistory.getHeartRateHistory({:period=>1});
            var item=history==null ? null : history.next();
            if (item!=null && item.data!=null && item.data>0) {values[0]=item.data.toNumber().toString();}
        }
    }
    function cell(x,y,k) {
        var idx=metrics[k];
        if (!sleeping && cardStyle==0) {
            box(x-51,y-34,102,68,16,0x293533);
            box(x-50,y-32,100,65,15,0x101918);
        }
        if (cardStyle==2 && !sleeping) {line(x-22,y+31,x+22,y+31,3,accent);}
        label(x,y-14,names[idx],sleeping ? dim : accent,G.FONT_XTINY);
        label(x,y+12,values[idx],sleeping ? 0x798580 : inkColor,G.FONT_TINY);
    }
    function onUpdate(dc) {
        ctx=dc;
        dc.setColor(G.COLOR_WHITE,G.COLOR_BLACK);
        dc.clear();
        if (sleeping && sleepStyle==2) {ctx=null;return;}
        var clock=System.getClockTime();
        var h=clock.hour;
        var m=clock.min;
        var s=clock.sec;
        var current=Time.now().value();
        if (current-last>=10 || last<0 || current<last) {sample();last=current;}
        scale=dc.getWidth()/466.0;
        dx=sleeping ? ((m%2==0)?-3:3) : 0;
        dy=sleeping ? ((m%4<2)?-3:3) : 0;
        if (!sleeping) {
            if(plate!=null){dc.drawBitmap(0,0,plate);}
            else{circ(233,233,230,0x080E0F);}
            if (rim!=2) {
            for (var i=0;i<60;i++) {
                var t=ticks[i];
                var lit=(rim==0 && i<=s)||(rim==1 && i==s);
                var ink=lit ? (i==s ? 0xFFFFFF : accent) : (i%5==0 ? 0x83908E : 0x34403F);
                line(t[0],t[1],t[2],t[3],(i%5==0||lit)?6:4,ink);
            }
            }
        }
        var hh=twelve ? ((h+11)%12+1) : h;
        var hi=sleeping ? 0x95A39D : inkColor;
        var lo=tinted ? (sleeping ? dim : accent) : hi;
        var info=Gregorian.info(Time.now(),Time.FORMAT_SHORT);
        var day=info.day.format("%02d");
        var month=info.month.format("%02d");
        var date=dayFirst ? day+" / "+month : month+" / "+day;
        var details=!sleeping || sleepStyle==0;
        if (details && shown[1]) {
            if (!sleeping) {
                line(xs[1]-86,ys[1],xs[1]-65,ys[1],3,accent);
                line(xs[1]+65,ys[1],xs[1]+86,ys[1],3,accent);
            }
            label(xs[1],ys[1],date,hi,G.FONT_TINY);
        }
        var cx=xs[0];
        var cy=ys[0];
        var z=zoom;
        if (style==0) {
            pair(cx-172*z,cy-56*z,hh,z,hi);
            pair(cx+20*z,cy-56*z,m,z,lo);
            circ(cx,cy-19*z,sleeping?2:6*z,lo);
            circ(cx,cy+19*z,sleeping?2:6*z,lo);
        } else if (style==1) {
            z=z*0.96;
            pair(cx-76*z,cy-124*z,hh,z,hi);
            pair(cx-76*z,cy+12*z,m,z,lo);
        } else {
            if (!sleeping) {
                for (var j=0;j<12;j++) {
                    var r=j*0.523598776;
                    var u=M.sin(r)*z;
                    var v=-M.cos(r)*z;
                    line(cx+u*92,cy+v*92,cx+u*103,cy+v*103,4,inkColor);
                }
            }
            hand((h%12)*5+m/12.0,57,sleeping?2:14,hi);
            hand(m,85,sleeping?2:9,lo);
            if (!sleeping && rim!=2) {hand(s,97,2,accent);}
            circ(cx,cy,sleeping?3:12*z,lo);
            if (!sleeping) {circ(cx,cy,6*z,0x152122);}
        }
        if (details) {
            for(var field=2;field<=4;field++) {
                if(shown[field]){cell(xs[field],ys[field],field-2);}
            }
        }
        if (!sleeping && twelve) {label(233,408,(h<12)?"AM":"PM",accent,G.FONT_XTINY);}
        ctx=null;
    }
}
