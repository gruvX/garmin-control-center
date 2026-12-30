// A compass cut into a lime ring. Rasterize at the requested size for the Windows shell.
pub fn mark(n: u32) -> Vec<u8> {
    let mut pixels = Vec::new();
    for row in 0..n {
        for col in 0..n {
            let mut opaque = 0;
            let mut lime = 0;
            for dy in 0..4 {
                for dx in 0..4 {
                    let x = (col as f32 + (dx as f32 + 0.5) / 4.) * 2. / n as f32 - 1.;
                    let y = (row as f32 + (dy as f32 + 0.5) / 4.) * 2. / n as f32 - 1.;
                    let r = x.hypot(y);
                    if (x.abs() - 0.66).max(0.).hypot((y.abs() - 0.66).max(0.)) > 0.33 {
                        continue;
                    }
                    opaque += 1;
                    if ((0.60..0.77).contains(&r) && (x < 0. || y.abs() > 0.26))
                        || ((x - y).abs() / 0.94 + (x + y).abs() / 0.34 < 1. && r > 0.092)
                    {
                        lime += 1;
                    }
                }
            }
            for (dark, bright) in [(20, 204), (28, 250), (25, 121)] {
                pixels.push(((dark * (opaque - lime) + bright * lime) / opaque.max(1)) as u8);
            }
            pixels.push((opaque * 255 / 16) as u8);
        }
    }
    pixels
}
