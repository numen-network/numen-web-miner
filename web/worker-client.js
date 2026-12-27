export function createCpuWorker(worker = new Worker(new URL('./live-worker.js',import.meta.url),{type:'module'})) {
  let pending, failed, closed = false;
  const rejectPending = error => { const p = pending; pending = null; p?.reject(error); };
  worker.onmessage = ({data}) => {
    if (!pending) return;
    if (data.error) { rejectPending(Error(data.error)); return; }
    const p = pending; pending = null; p.resolve(data);
  };
  worker.onerror = e => { failed=Error(e.message || 'CPU worker failed'); rejectPending(failed); };
  function request(data) {
    if (closed) return Promise.reject(Error('CPU worker stopped'));
    if (failed) return Promise.reject(failed);
    if (pending) return Promise.reject(Error('CPU worker busy'));
    return new Promise((resolve,reject)=>{
      pending={resolve,reject};
      try { worker.postMessage(data); } catch (e) { rejectPending(e); }
    });
  }
  return {ready:()=>request({type:'init'}),run: data=>request({type:'scan',...data}),
    close(){ if(closed)return;closed=true;worker.terminate();rejectPending(Error('CPU worker stopped')); }};
}
