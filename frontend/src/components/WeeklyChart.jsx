import {ResponsiveContainer,AreaChart,Area,CartesianGrid,XAxis,YAxis,Tooltip} from 'recharts'

export default function WeeklyChart({data}){
  return <ResponsiveContainer width="100%" height={215}>
    <AreaChart data={data} margin={{left:-24,right:16,top:10}}>
      <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#7653ef" stopOpacity=".25"/><stop offset="100%" stopColor="#7653ef" stopOpacity="0"/>
      </linearGradient></defs>
      <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4"/>
      <XAxis dataKey="label" stroke="var(--muted)" axisLine={false} tickLine={false} tickMargin={10}/>
      <YAxis stroke="var(--muted)" allowDecimals={false} axisLine={false} tickLine={false}/>
      <Tooltip contentStyle={{background:'var(--card)',borderRadius:10}} itemStyle={{color:'var(--ink)'}}/>
      <Area dataKey="previous" name="Prior week" type="monotone" stroke="#97bafa" strokeDasharray="5 5" fill="none" strokeWidth={2}/>
      <Area dataKey="current" name="Tasks completed" type="monotone" stroke="#7454ed" strokeWidth={3} fill="url(#area)" dot={{r:4,fill:'var(--card)'}}/>
    </AreaChart>
  </ResponsiveContainer>
}
