const L=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]}
const cr=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
const fin={l:{income:'#15803D',expense:'#DC2626',debt:'#7C3AED',warning:'#B45309'},d:{income:'#4ADE80',expense:'#F87171',debt:'#A78BFA',warning:'#FBBF24'}}
const dirs={
A:{p:{600:'#2563EB',700:'#1D4ED8',400:'#60A5FA',300:'#93C5FD',100:'#DBEAFE',900:'#1E3A8A'},l:{bg:'#F7F8FA',surface:'#FFFFFF',text:'#171B22',muted:'#5B6573'},d:{bg:'#0B0F17',surface:'#141A24',text:'#E7EBF1',muted:'#9BA6B5'}},
B:{p:{600:'#284B8F',700:'#1F3B75',400:'#7D9BD0',300:'#A9BEE2',100:'#DCE5F3',900:'#15264C'},l:{bg:'#F6F7FA',surface:'#FFFFFF',text:'#111826',muted:'#4E5869'},d:{bg:'#0A0E16',surface:'#121925',text:'#E6EAF0',muted:'#A0AABA'}},
C:{p:{600:'#2A4BE0',700:'#2139B8',400:'#7C9BFF',300:'#A9BDFF',100:'#DCE6FF',900:'#1B2C75'},l:{bg:'#F7F8FB',surface:'#FFFFFF',text:'#0F1420',muted:'#535C6B'},d:{bg:'#090C14',surface:'#131A28',text:'#ECEFF5',muted:'#A3ADBD'}}}
let fails=0
for(const [k,v] of Object.entries(dirs)){const rows=[]
 const chk=(n,a,b,min=4.5)=>{const r=cr(a,b);if(r<min)fails++;rows.push(`${r<min?'FALLA':'ok   '} ${r.toFixed(2)} ${n}`)}
 for(const m of ['l','d']){const t=v[m];for(const s of ['bg','surface']){chk(`${m} text/${s}`,t.text,t[s]);chk(`${m} muted/${s}`,t.muted,t[s]);for(const [f,c] of Object.entries(fin[m]))chk(`${m} ${f}/${s}`,c,t[s])}
  chk(`${m} link primario/surface`,m=='l'?v.p[600]:v.p[400],t.surface)}
 chk('blanco/primario600 (botón, tarjeta)','#FFFFFF',v.p[600]);chk('blanco/primario700','#FFFFFF',v.p[700]);chk('primario900/primario100 (chip)',v.p[900],v.p[100])
 chk('d texto oscuro/primario300 (botón oscuro)',v.p[900],v.p[300]);chk('blanco96/primario600','#F5F5F5',v.p[600])
 console.log('== '+k);console.log(rows.join('\n'))}
console.log('FALLAS',fails)
