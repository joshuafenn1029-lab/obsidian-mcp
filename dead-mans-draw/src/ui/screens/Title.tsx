import { useEffect, useState } from 'preact/hooks';
import { enterGame } from '../../app/flow';
import { artUrl, loadTexture } from '../art/textures';
import { Wordmark } from '../art/Wordmark';
import { Cylinder } from '../hud/Challenge';
import './title.css';

export function Loading() {
  const [rounds, setRounds] = useState(0);
  useEffect(() => { const t = setInterval(() => setRounds((n) => (n + 1) % 7), 320); return () => clearInterval(t); }, []);
  return <div class="screen loading"><Cylinder rounds={rounds} of={6} turning={false} /><p class="sr">Loading</p></div>;
}
export function Title() {
  const [cover, setCover] = useState(false);
  useEffect(() => { void loadTexture('title').then((img) => setCover(Boolean(img))); }, []);
  return (
    <button type="button" class="screen title" onClick={enterGame} aria-label="Dead Man’s Draw. Tap to begin">
      {cover ? <span class="cover-art" style={`background-image:url(${artUrl('title.webp')})`} /> : <span class="cover-sky"><i class="sun" /><i class="ground" /></span>}
      <Wordmark />
      <span class="begin show">Tap to begin</span>
      <span class="blurb">A true account of how you became the most wanted name on the wall, or went under it.</span>
    </button>
  );
}
