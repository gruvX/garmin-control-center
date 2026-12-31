    // Only the active second hand can request extra frames.
    const animateHands = @ANIMATE@;
    var handTimer = null;
    var lastSecond = -1;
    var edge = 0;
    var phase = 0.0;
    var visibleDial = false;
    function onShow() { visibleDial=true; }
    function onHide() { visibleDial=false; stopMotion(); }
    function startMotion() {
        if(!animateHands || handTimer!=null || sleeping || !visibleDial){return;}
        handTimer=new Toybox.Timer.Timer();
        handTimer.start(method(:frame),250,true);
    }
    function frame() as Void {
        if(!sleeping && visibleDial){WatchUi.requestUpdate();}
    }
    function stopMotion() {
        if(handTimer!=null){handTimer.stop();handTimer=null;}
        lastSecond=-1;
        phase=0.0;
    }
    function syncPhase(s){
        if(!animateHands){return;}
        var now=System.getTimer();
        if(s!=lastSecond || now<edge){lastSecond=s;edge=now;}
        phase=(now-edge)/1000.0;
        if(phase>0.99){phase=0.99;}
    }
    function angle(which,off,mode,h,m,s){
        var sec=s+0.0;
        if(mode==1){sec+=phase;}
        if(mode==2){sec+=M.sin(phase*6.2831853)*(1.0-phase)*0.32;}
        var deg=which==0 ? (h%12)*30+m*0.5+(mode==0?0.0:sec/120.0) :
            (which==1 ? m*6+(mode==0?0.0:sec/10.0) : sec*6.0);
        return (deg+off)*0.017453293;
    }
    function pointer(x,y,which,off,mode,h,m,s,pic,axle){
        var t=new G.AffineTransform();
        t.translate(px(x)*1.0,px(y)*1.0);
        t.rotate(angle(which,off,mode,h,m,s));
        t.translate(-pic.getWidth()/2.0,-axle*1.0);
        ctx.drawBitmap2(0,0,pic,{:transform=>t,:filterMode=>G.FILTER_MODE_BILINEAR});
    }
    function nightHand(x,y,len,which,off,h,m){
        var a=angle(which,off,0,h,m,0);
        line(x,y,x+len*M.sin(a),y-len*M.cos(a),which==0?5:3,which==0?0xB9CDD7:0x899CA6);
    }
