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

    # Actual drift tire PCM using the source functions and live filter/envelope.
    drive=(root/'src/drive-feel.js').read_text()
    drift=re.sub(r'^export ', '', drive[drive.index('const driftClamp='):drive.index('// REBIRTH III:')], flags=re.M)
    landmarks=(root/'src/landmarks.js').read_text()
    tires=re.sub(r'^export ', '', landmarks[landmarks.index('export function tireMix'):], flags=re.M)
    drift_pcm=p.evaluate('async()=>{'+drift+tires+"""
        const values=[];
        for(const wet of [false,true])for(const [name,slip,active] of [['grip',0,true],['slide',1.45,true],['paused',1.45,false]]){
            const rate=22050,n=rate,ctx=new OfflineAudioContext(1,n,rate),b=ctx.createBuffer(1,n,rate),a=b.getChannelData(0);
            let seed=17;for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=seed/2147483648-1;}
            const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),mix=driftTireMix(tireMix({id:'main'},wet,65,false,active),{slip},active);
            s.buffer=b;f.type='bandpass';f.Q.value=.9;g.gain.value=0;g.gain.setTargetAtTime(mix.gain,0,.10);f.frequency.setTargetAtTime(mix.hz,0,.12);s.connect(f).connect(g).connect(ctx.destination);s.start();
            const pcm=(await ctx.startRendering()).getChannelData(0);let sum=0,peak=0;
            for(let i=rate/2|0;i<n;i++){if(!Number.isFinite(pcm[i]))throw Error('nonfinite');sum+=pcm[i]**2;peak=Math.max(peak,Math.abs(pcm[i]));}
            values.push({wet,name,...mix,rms:Math.sqrt(sum/(n-(rate/2|0))),peak});
        }return values;
    }""")
    for wet in (False,True):
        a=[x for x in drift_pcm if x['wet']==wet]
        assert a[1]['rms']>a[0]['rms']>0 and a[2]['rms']==0 and all(x['peak']<1 for x in a),a
    print('PASS REBIRTH drift tire OfflineAudioContext PCM',drift_pcm,flush=True)
    b.close()
