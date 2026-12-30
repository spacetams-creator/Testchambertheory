"""Records narrator lines and measures them. Run it through record-voice.sh, which sets up the voice."""
import json, os, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC, VOICE = os.path.join(ROOT, 'public'), os.path.join(ROOT, '.voice')
READ = "const s=require('fs').readFileSync(process.argv[1],'utf8');console.log(JSON.stringify(new Function(s+';return LINES')()))"
lines = json.loads(subprocess.check_output(['node', '-e', READ, os.path.join(PUBLIC, 'lines.js')]))
wanted = sys.argv[1:]
unknown = [i for i in wanted if i not in lines]
if unknown:
    sys.exit('not in lines.js: ' + ' '.join(unknown))

if wanted:
    import soundfile
    from kokoro_onnx import Kokoro
    kokoro = Kokoro(os.path.join(VOICE, 'kokoro-v1.0.onnx'), os.path.join(VOICE, 'voices-v1.0.bin'))
    # These settings are the narrator. Changing any of them makes new lines sound like someone else.
    SOUND = 'highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,loudnorm=I=-15:TP=-1.5'
    for i in wanted:
        text = lines[i].get('say', lines[i]['t']).replace('*', '')
        samples, rate = kokoro.create(text, voice='am_santa', speed=1.3, lang='en-us', trim=False)
        with tempfile.TemporaryDirectory() as d:
            wav = os.path.join(d, 'line.wav')
            soundfile.write(wav, samples, rate)
            subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', SOUND, '-ar', '24000', '-ac', '1', '-b:a', '48k', os.path.join(PUBLIC, 'voice', i + '.mp3')])
        print('recorded', i)

times = {}
for i in lines:
    mp3 = os.path.join(PUBLIC, 'voice', i + '.mp3')
    if not os.path.exists(mp3):
        print('no recording yet:', i)
        continue
    times[i] = round(float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3])), 2)
with open(os.path.join(PUBLIC, 'voice-times.js'), 'w') as f:
    f.write('// Length of each recording in seconds, written by the recording script.\nconst VOICE_TIMES = ' + json.dumps(times, indent=1) + ';\n')
print(len(times), 'recordings measured')
