// Dependency-free preview for environments without access to npm.
export default function OfflineChart({data}){
  const max = Math.max(4,...data.flatMap(d=>[d.current,d.previous]))
  const ceiling = Math.ceil(max/4)*4
  const y = value=>185-value*170/ceiling
  function line(key) {
    return data.reduce((path,d,i)=>{
      if(!i) return 'M0 '+y(d[key])
      const mid = (i-.5)*100
      return path+' C'+mid+' '+y(data[i-1][key])+' '+mid+' '+y(d[key])+' '+i*100+' '+y(d[key])
    },'')
  }
  return <div className="plot">
    {[0,1,2,3,4].map(i=><div key={i} style={{top:y(i*ceiling/4)}}><span>{i*ceiling/4}</span></div>)}
    <svg viewBox="0 0 600 200" preserveAspectRatio="none" width="100%" height="200">
      <defs><linearGradient id="shade" x2="0%" y2="100%">
        <stop stopColor="#7956fa" stopOpacity=".25"/><stop offset="100%" stopColor="#7956fa" stopOpacity=".01"/>
      </linearGradient></defs>
      <path d={line('current')+' L600 185 H0 Z'} fill="url(#shade)"/>
      <path d={line('previous')} stroke="#94bbfa" strokeWidth="2" strokeDasharray="6 5" fill="none"/>
      <path d={line('current')} stroke="#7454ed" strokeWidth="3" fill="none"/>
    </svg>
    {data.map((d,i)=><span key={d.date} style={{left:i*100/6+'%'}}>{d.label}
      <b tabIndex="0" style={{top:y(d.current)-200}} aria-label={d.date+' completed '+d.current+', prior week '+d.previous}>
        <em>{d.date} · {d.current} vs {d.previous}</em></b></span>)}
  </div>
}
