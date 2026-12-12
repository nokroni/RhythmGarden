import React, {useEffect, useState} from 'react';
import {localize, type Language} from './i18n';

export type ControlsState = {
  language: Language;
  open: boolean;
  social: boolean;
  sharing: boolean;
  rest: boolean;
  sample: boolean;
  motion: boolean;
  state: string;
  flowerStatus: string;
};
export type PanelCommand = 'hide' | 'share' | 'unshare' | 'settings' | 'end';

export function SessionControls({state: s, send}: {state: ControlsState; send: (command: PanelCommand) => void}) {
  const view = (
    <section className={`session-controls ${s.motion ? '' : 'motion-paused'}`}
      aria-label="Session controls"
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          send('hide');
        }
      }}>
      <div className="controls-heading">
        <h2>Session controls</h2>
        <button aria-label="Hide controls" className="close-panel" onClick={() => send('hide')}>×</button>
      </div>
      <section className="info-card tinted" aria-live="polite">
        <h3>Pet sharing</h3>
        {s.social ? <>
          <p>{s.sharing ? 'Only your work or break status is visible in this garden.' : 'Your pet status is hidden from friends.'}</p>
          <button className="wide" onClick={() => send(s.sharing ? 'unshare' : 'share')}>
            {s.sharing ? 'Hide pet status' : 'Share pet status'}
          </button>
        </> : <p>You are working alone. Your pet status stays private.</p>}
      </section>
      <section className="info-card">
        <h3>Your private flower</h3>
        <p>{(s.rest || s.state==='Camera off') && s.flowerStatus === 'Last observation · frozen'
          ? 'Your flower keeps its last observation while the camera is off.'
          : s.flowerStatus}</p>
        <p>Only you can see your observations.</p>
      </section>
      <div className="panel-actions">
        <button onClick={() => send('settings')}>Settings</button>
        <button onClick={() => send('end')}>End session</button>
      </div>
      {s.social && <p className="panel-note">Sharing is simulated on this device.</p>}
    </section>
  );
  return localize(view, s.language, []);
}

// This window displays an explicit snapshot. It never owns camera, sharing or session state.
export function ControlsWindow() {
  const [state, setState] = useState<ControlsState | null>(null);
  useEffect(() => {
    const dispose = window.desktop?.onControlsState(setState);
    window.desktop?.requestControlsState();
    return dispose;
  }, []);
  useEffect(() => {
    if(state) document.documentElement.lang = state.language === 'zh' ? 'zh-CN' : state.language;
  }, [state?.language]);
  if(!state) return null;
  return <SessionControls state={state} send={cmd => window.desktop?.sendControlCommand(cmd)}/>;
}
