"""Actual Chromium Web Audio; no engine startup, Three.js, or GPU."""
from pathlib import Path
import re, shutil
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as w:
    b=w.chromium.launch(headless=True,executable_path=shutil.which('chromium') or w.chromium.executable_path,args=['--no-sandbox','--disable-gpu'])
    p=b.new_page()
    p.set_content('<!doctype html><title>ROAD FURY XI Audio QA</title>')
    voices=re.sub(r'^export ', '', (root/'src/mount-voice.js').read_text(), flags=re.M)
    voice_metrics=p.evaluate('async()=>{'+voices+'''\n                const results=[];\n                for(const id of mountVoiceIds){const pcm=renderMountVoice(id),ctx=new OfflineAudioContext(1,pcm.data.length,pcm.rate),b=ctx.createBuffer(1,pcm.data.length,pcm.rate);b.getChannelData(0).set(pcm.data);const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=b;gain.gain.value=.19;source.connect(gain).connect(ctx.destination);source.start();const rendered=await ctx.startRendering();let peak=0,sum=0;for(const v of rendered.getChannelData(0)){if(!Number.isFinite(v))throw Error('nonfinite voice');peak=Math.max(peak,Math.abs(v));sum+=v*v;}results.push({id,peak,rms:Math.sqrt(sum/pcm.data.length),seconds:pcm.data.length/pcm.rate});}return results;\n            }''')
    assert len(voice_metrics)==20 and all(0.1<m['peak']<.2 and m['rms']>.005 and m['seconds']<1 for m in voice_metrics),voice_metrics
    print('PASS 20 original mount voices OfflineAudioContext',voice_metrics,flush=True)
    score=(root/'src/soundtrack.js').read_text()
    score=re.sub(r'^export ', '', score, flags=re.M)
    # Real Chromium OfflineAudioContext; no claim of speaker or human listening.
    metrics=p.evaluate('async()=>{'+score+'''
        const values=[];
        for(const key of ['menu','road','heaven','victory','finish']){
            const b=await renderSoundtrack(key);
            const layers=[];
            for(let c=0;c<2;c++){
                const x=b.getChannelData(c);let peak=0,sum=0;
                for(const v of x){if(!Number.isFinite(v))throw Error('non-finite PCM');peak=Math.max(peak,Math.abs(v));sum+=v*v;}
                layers.push({peak,rms:Math.sqrt(sum/x.length)});
            }
            values.push({key,channels:b.numberOfChannels,rate:b.sampleRate,seconds:b.duration,layers});
        }
        return values;
    }''')
    for m in metrics:
        assert m['channels']==2 and m['rate']==22050 and 2<m['seconds']<19,m
        assert all(0.005<layer['rms']<0.5 and layer['peak']<1 for layer in m['layers']),m
    print('PASS real offline Web Audio score rendering',metrics,flush=True)

    b.close()
