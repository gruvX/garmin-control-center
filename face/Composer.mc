    // Each number is a grid of sixteen transparent glyphs cut from one bitmap.
    // The font file stays in the editable project on the computer.
    function stamp(x,y,text,sheet,w,h,step) {
        var count=text.length();
        var left=px(x)-((count-1)*step+w)/2;
        var top=px(y)-h/2;
        var screen=ctx.getWidth();
        for(var i=0;i<count;i++){
            var n="0123456789:.-/% ".find(text.substring(i,i+1));
            if(n!=null && n<15 && left+w>0 && left<screen && top+h>0 && top<screen) {
                var ax=left<0?0:left;
                var ay=top<0?0:top;
                var bx=(left+w>screen)?screen:left+w;
                var by=(top+h>screen)?screen:top+h;
                ctx.setClip(ax,ay,bx-ax,by-ay);
                ctx.drawBitmap(left-(n%4)*w,top-(n/4).toNumber()*h,sheet);
            }
            left+=step;
        }
        ctx.clearClip();
    }
    function arcPart(x,y,r,pen,c,angle,span) {
        if(span<=0){return;}
        color(c);
        ctx.setPenWidth(px(pen)>0?px(pen):1);
        ctx.drawArc(px(x),px(y),px(r),G.ARC_CLOCKWISE,angle,(angle-span+720)%360);
    }
    function ring(x,y,size,pen,c,bg,soft,halo,depth,src,variant,s,m,h) {
        var part=0.0;
        if(src<2) {
            var value=values[src==0?7:2];
            if(value!="--"){part=value.toNumber()/100.0;}
        } else if(src==2){part=s/60.0;}
        else if(src==3){part=m/60.0;}
        else {part=((h%12)*60+m)/720.0;}
        var r=size/2.0;
        var angle=variant==1?225:90;
        var arc=variant==1?270:360;
        var used=part>=1?arc:(part*arc).toNumber();
        if(depth>0){arcPart(x,y+depth,r,pen,0x010207,angle,arc);}
        if(halo>0){arcPart(x,y,r,pen+halo/2,soft,angle,used);}
        arcPart(x,y,r,pen,bg,angle,arc);
        arcPart(x,y,r,pen,c,angle,used);
        if(depth>0 && r>pen/2){arcPart(x,y,r+pen/2-1,1,0xDDE8EF,angle,used);}
    }
    function collect() {
        historyPoints=[];
        if(Toybox has :SensorHistory && SensorHistory has :getHeartRateHistory) {
            var it=SensorHistory.getHeartRateHistory({:period=>24,:order=>SensorHistory.ORDER_NEWEST_FIRST});
            if(it==null){return;}
            for(var i=0;i<24;i++) {
                var entry=it.next();
                if(entry==null){break;}
                if(entry.data!=null && entry.data>0 && entry.data<260){historyPoints.add(entry.data);}
            }
        }
    }
    function chart(x,y,w,h,pen,c,soft,halo,depth,variant) {
        var count=historyPoints.size();
        if(count<2){label(x,y,"--",c,G.FONT_XTINY);return;}
        var low=260;
        var high=0;
        for(var j=0;j<count;j++){
            var v=historyPoints[j];
            if(v<low){low=v;}
            if(v>high){high=v;}
        }
        var span=high-low+8.0;
        var right=x+w/2.0;
        var base=y+h/2.0;
        var prevX=right;
        var prevY=base;
        for(var i=0;i<count;i++){
            var u=right-i*w/(count-1.0);
            var t=base-(historyPoints[i]-low+4)*h/span;
            if(variant==1){prevX=u;prevY=base;}
            if(i>0||variant==1) {
                if(depth>0){line(prevX,prevY+depth,u,t+depth,pen,0x010207);}
                if(halo>0){line(prevX,prevY,u,t,pen+halo/3,soft);}
                line(prevX,prevY,u,t,pen,c);
            }
            prevX=u;prevY=t;
        }
    }
    function sleepTime(x,y,size,h,m){
        var z=size/150.0;
        if(z>0.85){z=0.85;}
        if(z<0.36){z=0.36;}
        if(x<176*z){x=176*z;}
        if(x>466-176*z){x=466-176*z;}
        if(y<68*z){y=68*z;}
        if(y>466-68*z){y=466-68*z;}
        pair(x-172*z,y-56*z,h,z,0x98A6AB);
        pair(x+20*z,y-56*z,m,z,0x98A6AB);
        circ(x,y-18*z,2,dim);
        circ(x,y+18*z,2,dim);
    }
    function onUpdate(dc){
        ctx=dc;
        dc.setColor(G.COLOR_WHITE,G.COLOR_BLACK);
        dc.clear();
        var clock=System.getClockTime();
        var h=clock.hour;
        var hh=twelve?((h+11)%12+1):h;
        var m=clock.min;
        var s=clock.sec;
        @MOTION@
        scale=dc.getWidth()/466.0;
        dx=sleeping?((m%2==0)?-3:3):0;
        dy=sleeping?((m%4<2)?-3:3):0;
        if(sleeping){
            if(sleepStyle!=2){@SLEEP@}
            ctx=null;
            return;
        }
        var now=Time.now().value();
        if(last<0 || now-last>=10 || now<last){sample();last=now;}
        @HISTORY@
        dc.drawBitmap(0,0,plate);
        var clockText=hh.format("%02d")+":"+m.format("%02d");
        var info=Gregorian.info(Time.now(),Time.FORMAT_SHORT);
        var day=info.day.format("%02d");
        var month=info.month.format("%02d");
        var dateText=dayFirst?day+"/"+month:month+"/"+day;
        var index=0;
@DRAW@
        ctx=null;
    }
}
