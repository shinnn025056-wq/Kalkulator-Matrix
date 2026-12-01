/* Pirate Gauss-Jordan | Adaptive matrix sizes up to 1000 x 1000 */
'use strict';
const MAX_SIZE = 1000;
const INPUT_GRID_LIMIT = 2500; // above this, use TSV editor to avoid thousands of DOM inputs
const STEP_MATRIX_LIMIT = 100; // snapshots only for small matrices
const MAX_LOGGED_STEPS = 60;
const EPSILON = 1e-10;
let lastResult = null;
let calculating = false;
const $ = (id) => document.getElementById(id);

document.addEventListener('DOMContentLoaded', () => {
  $('btnBuat').addEventListener('click', buatMatriks);
  $('btnHitung').addEventListener('click', hitungGaussJordan);
  $('btnReset').addEventListener('click', resetKalkulator);
  $('btnIsiNol').addEventListener('click', isiNol);
  $('btnPaste').addEventListener('click', pasteMatriks);
  $('btnCopy').addEventListener('click', copyHasil);
  $('mode').addEventListener('change', updateModeHelp);
  $('baris').addEventListener('change', () => { if ($('mode').value === 'inverse') $('kolom').value = $('baris').value; });
  updateModeHelp();
});
function updateModeHelp() {
  const mode = $('mode').value;
  $('modeHelp').textContent = mode === 'system' ? 'Setiap baris adalah persamaan; kolom terakhir berisi konstanta.' : mode === 'inverse' ? 'Masukkan matriks persegi A. Kalkulator mengolah [A | I] untuk mencari A⁻¹.' : 'Ubah matriks ke Reduced Row Echelon Form.';
  if (mode === 'inverse') $('kolom').value = $('baris').value;
  $('kolom').disabled = mode === 'inverse';
}
function getSize() {
  const rows = Number($('baris').value), cols = Number($('kolom').value);
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1 || rows > MAX_SIZE || cols > MAX_SIZE) throw new Error(`Jumlah baris dan kolom harus bilangan bulat dari 1 sampai ${MAX_SIZE.toLocaleString('id-ID')}.`);
  if (rows * cols > 1000000) throw new Error('Maksimum 1.000.000 elemen per matriks input (1000 × 1000).');
  if ($('mode').value === 'inverse' && rows !== cols) throw new Error('Mode invers memerlukan matriks persegi.');
  if ($('mode').value === 'system' && cols < 2) throw new Error('Mode sistem persamaan memerlukan minimal 2 kolom.');
  return {rows, cols};
}
function currentValues() {
  const editor = $('matriks').querySelector('.editor-tsv');
  if (editor) return editor.value;
  const inputs = [...document.querySelectorAll('.input-matriks')];
  return inputs.map(input => input.value);
}
function buatMatriks() {
  try {
    const {rows, cols} = getSize();
    const oldRows = document.querySelectorAll('.baris-matriks');
    const oldEditor = $('matriks').querySelector('.editor-tsv');
    let oldValues = null, oldCols = 0;
    if (oldEditor) {
      oldValues = parseTSV(oldEditor.value, false);
      oldCols = oldValues.length ? oldValues[0].length : 0;
    } else if (oldRows.length) {
      oldCols = oldRows[0].children.length;
      oldValues = [];
      for (let r=0;r<oldRows.length;r++) oldValues.push([...oldRows[r].querySelectorAll('input')].map(el=>el.value));
    }
    $('matriks').replaceChildren();
    if (rows * cols > INPUT_GRID_LIMIT) {
      const editor = document.createElement('textarea');
      editor.className = 'editor-tsv'; editor.spellcheck = false; editor.wrap = 'off';
      editor.setAttribute('aria-label', 'Editor matriks berupa tab dan baris');
      const data = [];
      for (let r=0;r<rows;r++) {
        const row=[];
        for(let c=0;c<cols;c++) row.push(oldValues && r<oldValues.length && c<oldCols ? String(oldValues[r][c] ?? 0) : '0');
        data.push(row.join('\t'));
      }
      editor.value=data.join('\n');
      $('matriks').appendChild(editor);
      $('matriks').insertAdjacentHTML('beforeend', `<p class="hint">Mode matriks besar: gunakan editor tab-delimited. Copy/paste dari Excel dapat dilakukan langsung. Total ${rows.toLocaleString('id-ID')} × ${cols.toLocaleString('id-ID')} = ${(rows*cols).toLocaleString('id-ID')} elemen.</p>`);
    } else {
      const fragment = document.createDocumentFragment();
      for (let r=0;r<rows;r++) {
        const rowEl=document.createElement('div'); rowEl.className='baris-matriks';
        for(let c=0;c<cols;c++) {
          const input=document.createElement('input'); input.type='number'; input.step='any'; input.inputMode='decimal';
          input.value=oldValues && r<oldValues.length && c<oldCols ? String(oldValues[r][c] ?? 0) : '0';
          input.className='input-matriks'; input.title=`Baris ${r+1}, Kolom ${c+1}`; input.setAttribute('aria-label',input.title); rowEl.appendChild(input);
        }
        fragment.appendChild(rowEl);
      }
      $('matriks').appendChild(fragment);
    }
    clearOutput(); showMessage(`Matriks ${rows} × ${cols} berhasil dibuat.`, 'success');
  } catch(err) { showMessage(err.message,'error'); }
}
function clearOutput() {
  $('hasil').innerHTML='<div class="kosong">Hasil akan muncul setelah perhitungan.</div>';
  $('steps').innerHTML='<div class="kosong">Langkah operasi akan ditampilkan setelah perhitungan.</div>';
  $('btnCopy').disabled=true; lastResult=null;
}
function showMessage(text,type){$('pesan').innerHTML=`<span class="pesan-${type}">${escapeHTML(text)}</span>`;}
function escapeHTML(text){return String(text).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function parseTSV(text, strict=true) {
  const lines=text.trim().split(/\r?\n/);
  const matrix=lines.map(line=>line.trim().split(/[\t,; ]+/).filter(token=>token.length).map(Number));
  if(!matrix.length || !matrix[0].length) throw new Error('Editor matriks kosong. Isi atau paste data terlebih dahulu.');
  const width=matrix[0].length;
  if(matrix.some(row=>row.length!==width)) throw new Error('Data harus berbentuk persegi panjang: jumlah kolom setiap baris harus sama.');
  if(strict && matrix.some(row=>row.some(v=>!Number.isFinite(v)))) throw new Error('Matriks mengandung nilai bukan angka.');
  return matrix;
}
function readInputMatrix() {
  const {rows,cols}=getSize();
  const editor=$('matriks').querySelector('.editor-tsv');
  if(editor) {
    const matrix=parseTSV(editor.value);
    if(matrix.length!==rows || matrix[0].length!==cols) throw new Error(`Data editor berukuran ${matrix.length} × ${matrix[0].length}, sedangkan pengaturan ${rows} × ${cols}. Klik Buat/Ubah Matriks untuk menyelaraskan ukuran.`);
    return matrix;
  }
  const inputs=[...document.querySelectorAll('.input-matriks')];
  if(inputs.length!==rows*cols) throw new Error('Buat matriks terlebih dahulu agar ukuran input sesuai.');
  const matrix=[];
  for(let r=0;r<rows;r++) {const row=[];for(let c=0;c<cols;c++){const raw=inputs[r*cols+c].value.trim();if(raw===''||!Number.isFinite(Number(raw)))throw new Error(`Input baris ${r+1}, kolom ${c+1} belum valid.`);row.push(Number(raw));}matrix.push(row);}
  return matrix;
}
function isiNol(){const editor=$('matriks').querySelector('.editor-tsv');if(editor){const {rows,cols}=getSize();editor.value=Array.from({length:rows},()=>Array(cols).fill('0').join('\t')).join('\n');}else document.querySelectorAll('.input-matriks').forEach(el=>el.value='0');}
async function hitungGaussJordan() {
  if(calculating) return;
  try {
    const input=readInputMatrix(), mode=$('mode').value;
    let working=input.map(row=>row.slice());
    if(mode==='inverse') {const n=input.length;working=input.map((row,i)=>row.concat(Array.from({length:n},(_,j)=>i===j?1:0)));}
    calculating=true;$('btnHitung').disabled=true;showMessage('Perhitungan sedang berjalan. Matriks besar dapat membutuhkan waktu…','success');
    const result=await runRREFWorker(working, mode);
    const html=renderResult(result,mode,input);
    $('hasil').innerHTML=html;
    $('steps').innerHTML=renderSteps(result.steps, input.length, input[0].length);
    $('btnCopy').disabled=false;
    lastResult={matrix:result.matrix,mode,input,rank:result.rank,pivotColumns:result.pivotColumns};
    // Tracking perhitungan berhasil
if (window.goatcounter) {
    window.goatcounter.count({
        path: 'hitung-rref',
        title: 'Kalkulator digunakan',
        event: true
    });
}
    showMessage(`Selesai. Rank ${result.rank}. ${result.note||''}`,'success');
  } catch(err) {showMessage(err.message||'Perhitungan gagal.','error');}
  finally {calculating=false;$('btnHitung').disabled=false;}
}
function runRREFWorker(matrix,mode) {
  if(!window.Worker || !window.Blob || !window.URL.createObjectURL) return Promise.resolve(rrefWithSteps(matrix));
  const workerCode=`const EPS=${EPSILON};const MAX=${MAX_LOGGED_STEPS};const SNAP=${STEP_MATRIX_LIMIT};
function fmt(n){if(Math.abs(n)<EPS)n=0;if(Math.abs(n-Math.round(n))<1e-9)return String(Math.round(n));return Number(n.toPrecision(8)).toString();}
function rref(M){const A=M.map(row=>row.slice()),m=A.length,n=A[0].length;let pr=0;const piv=[],steps=[];function snap(desc){if(steps.length<MAX)steps.push({description:desc,matrix:m*n<=SNAP*SNAP?A.map(row=>row.slice()):null});}
snap('Matriks awal.');for(let c=0;c<n&&pr<m;c++){let best=pr;for(let r=pr+1;r<m;r++)if(Math.abs(A[r][c])>Math.abs(A[best][c]))best=r;if(Math.abs(A[best][c])<EPS){continue;}if(best!==pr){const temp=A[best];A[best]=A[pr];A[pr]=temp;snap('Tukar R'+(pr+1)+' dengan R'+(best+1)+'.');}
const p=A[pr][c];if(Math.abs(p-1)>EPS){const row=A[pr];for(let j=0;j<n;j++)row[j]/=p;snap('R'+(pr+1)+' dibagi pivot '+fmt(p)+'.');}
const prow=A[pr];for(let r=0;r<m;r++){if(r===pr)continue;const f=A[r][c];if(Math.abs(f)<EPS)continue;const row=A[r];for(let j=c;j<n;j++)row[j]-=f*prow[j];row[c]=0;snap('R'+(r+1)+' ← R'+(r+1)+' − ('+fmt(f)+')R'+(pr+1)+'.');}piv.push(c);pr++;}
for(let r=0;r<m;r++)for(let c=0;c<n;c++)if(Math.abs(A[r][c])<EPS)A[r][c]=0;if(steps.length>=MAX)steps.push({description:'Log langkah dibatasi agar memori tetap efisien. Perhitungan tetap diselesaikan.',matrix:null});return {matrix:A,rank:piv.length,pivotColumns:piv,steps};}
self.onmessage=e=>{try{const data=e.data;let res=rref(data.matrix);let rankA=null;if(data.mode==='system'){rankA=rref(data.matrix.map(row=>row.slice(0,row.length-1))).rank;}else if(data.mode==='inverse'){rankA=rref(data.original).rank;}self.postMessage({ok:true,result:res,rankA});}catch(err){self.postMessage({ok:false,error:String(err.message||err)});}};`;
  const blob=new Blob([workerCode],{type:'text/javascript'}),url=URL.createObjectURL(blob);
  return new Promise((resolve,reject)=>{const worker=new Worker(url);worker.onmessage=e=>{worker.terminate();URL.revokeObjectURL(url);if(e.data.ok)resolve({...e.data.result,rankA:e.data.rankA});else reject(new Error(e.data.error));};worker.onerror=e=>{worker.terminate();URL.revokeObjectURL(url);reject(new Error('Worker perhitungan gagal. Coba matriks lebih kecil atau browser terbaru.'));};worker.postMessage({matrix,mode,original:mode==='inverse'?matrix.map(row=>row.slice(0,row.length/2)):matrix});});
}
function rrefWithSteps(matrix){ // fallback for browsers without Web Worker
 const A=matrix.map(row=>row.slice()),rows=A.length,cols=A[0].length;let pivotRow=0;const pivotColumns=[],steps=[];
 const snapshot=description=>{if(steps.length<MAX_LOGGED_STEPS)steps.push({description,matrix:rows*cols<=STEP_MATRIX_LIMIT*STEP_MATRIX_LIMIT?A.map(row=>row.slice()):null});};snapshot('Matriks awal.');
 for(let col=0;col<cols&&pivotRow<rows;col++){let best=pivotRow;for(let r=pivotRow+1;r<rows;r++)if(Math.abs(A[r][col])>Math.abs(A[best][col]))best=r;if(Math.abs(A[best][col])<EPSILON)continue;if(best!==pivotRow){[A[best],A[pivotRow]]=[A[pivotRow],A[best]];snapshot(`Tukar baris R${pivotRow+1} ↔ R${best+1}.`);}const pivot=A[pivotRow][col];for(let c=col;c<cols;c++)A[pivotRow][c]/=pivot;for(let r=0;r<rows;r++){if(r===pivotRow)continue;const factor=A[r][col];if(Math.abs(factor)<EPSILON)continue;for(let c=col;c<cols;c++)A[r][c]-=factor*A[pivotRow][c];A[r][col]=0;}pivotColumns.push(col);pivotRow++;}
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)if(Math.abs(A[r][c])<EPSILON)A[r][c]=0;return{matrix:A,rank:pivotColumns.length,pivotColumns,steps};}
function renderResult(result,mode,original){const A=result.matrix,rank=result.rank,piv=result.pivotColumns;let rankLabel=String(rank);if(mode==='system')rankLabel=`${result.rankA} / ${rank} (A / augmented)`;
 let html=`<h3>🌊 Bentuk RREF</h3>${matrixOutput(A,mode==='system'?A[0].length-1:mode==='inverse'?original.length:-1)}<div class="stats"><div><b>Rank</b><span>${rankLabel}</span></div><div><b>Pivot</b><span>${piv.length?piv.map(x=>x+1).join(', '):'—'}</span></div><div><b>Ukuran</b><span>${A.length} × ${A[0].length}</span></div></div>`;
 if(mode==='system')html+=`<h3>🧮 Analisis Sistem Persamaan</h3>${analyzeSystem(A,original[0].length-1,result.rankA,rank)}`;
 if(mode==='inverse'){const n=original.length,left=A.map(row=>row.slice(0,n)),right=A.map(row=>row.slice(n));if(rank===n&&isIdentity(left))html+=`<h3>🏴‍☠️ Matriks Invers</h3><p class="result-note">Matriks A invertibel. Bagian kanan dari RREF [A | I] adalah A⁻¹.</p>${matrixOutput(right)}<h3>Verifikasi A × A⁻¹</h3>${matrixOutput(multiply(original,right))}`;else html+=`<div class="info-invers"><strong>Matriks tidak memiliki invers.</strong><p>Rank matriks A = ${result.rankA ?? 'tidak tersedia'}, sedangkan ordo A = ${n}. Matriks singular.</p></div>`;}
 return html;}
function matrixOutput(matrix,separator=-1){const count=matrix.length*matrix[0].length;if(count>10000){const txt=matrix.map(row=>row.map(formatNumber).join('\t')).join('\n');return `<div class="matrix-large-note">Hasil ${matrix.length} × ${matrix[0].length} terlalu besar untuk tabel visual. Salin hasil dari area teks di bawah.</div><textarea class="hasil-tsv" readonly spellcheck="false">${escapeHTML(txt)}</textarea>`;}
 let html='<div class="table-wrap"><table class="tabel-hasil"><tbody>';matrix.forEach(row=>{html+='<tr>';row.forEach((value,j)=>html+=`<td class="${j===separator?'pembatas-tengah':''}">${formatFractionHTML(value)}</td>`);html+='</tr>';});return html+'</tbody></table></div>';}
function analyzeSystem(rref,variableCount,rankA,rankAug){const inconsistent=rref.some(row=>row.slice(0,variableCount).every(v=>Math.abs(v)<EPSILON)&&Math.abs(row[variableCount])>EPSILON);if(inconsistent)return`<div class="analysis error-box"><b>Sistem tidak memiliki solusi.</b><p>Baris [0 … 0 | c], c ≠ 0 ditemukan.</p></div>`;if(rankA===variableCount){const solution=Array(variableCount).fill(0);for(const row of rref){const pivot=row.slice(0,variableCount).findIndex(v=>Math.abs(v-1)<EPSILON);if(pivot>=0)solution[pivot]=row[variableCount];}if(variableCount>80)return`<div class="analysis success-box"><b>Solusi tunggal.</b><p>Rank koefisien sama dengan jumlah variabel. Untuk menghindari tampilan terlalu panjang, solusi disajikan dalam TSV.</p><textarea class="hasil-tsv" readonly>${escapeHTML(solution.map((v,i)=>`x${i+1}\t${formatNumber(v)}`).join('\n'))}</textarea></div>`;return`<div class="analysis success-box"><b>Solusi tunggal.</b><p>Rank matriks koefisien sama dengan jumlah variabel.</p><div class="solution-grid">${solution.map((v,i)=>`<span>x<sub>${i+1}</sub> = ${formatNumber(v)}</span>`).join('')}</div></div>`;}return`<div class="analysis info-box"><b>Solusi tak hingga.</b><p>Sistem konsisten; variabel bebas: ${variableCount-rankA}.</p></div>`;}
function renderSteps(steps,rows,cols){if(!steps.length)return'<p>Tidak ada langkah.</p>';if(rows*cols>STEP_MATRIX_LIMIT*STEP_MATRIX_LIMIT)return`<div class="info-box">Matriks besar: log operasi dibatasi dan snapshot matriks tidak ditampilkan agar browser tetap responsif.</div><details class="step-details"><summary>Ringkasan langkah (${steps.length})</summary><ol class="step-list">${steps.map((s,i)=>`<li>${escapeHTML(s.description)}</li>`).join('')}</ol></details>`;return`<details class="step-details" open><summary>Rincian ${steps.length} langkah</summary><ol class="step-list">${steps.map((s,i)=>`<li><strong>Langkah ${i+1}:</strong> ${escapeHTML(s.description)}${s.matrix?matrixOutput(s.matrix):''}</li>`).join('')}</ol></details>`;}
function isIdentity(matrix){return matrix.every((row,i)=>row.every((v,j)=>Math.abs(v-(i===j?1:0))<1e-8));}
function multiply(A,B){return A.map(row=>B[0].map((_,j)=>row.reduce((sum,v,k)=>sum+v*B[k][j],0)));}
function formatNumber(n){if(Math.abs(n)<EPSILON)n=0;if(Math.abs(n-Math.round(n))<1e-9)return String(Math.round(n));return Number(n.toPrecision(8)).toString();}
function formatFractionHTML(value){if(!Number.isFinite(value))return escapeHTML(String(value));if(Math.abs(value)<EPSILON)return'0';const sign=value<0?-1:1,x=Math.abs(value);if(Math.abs(x-Math.round(x))<1e-9)return escapeHTML(String(sign*Math.round(x)));let bestN=Math.round(x),bestD=1,bestErr=Math.abs(x-bestN);for(let d=1;d<=1000;d++){const n=Math.round(x*d),err=Math.abs(x-n/d);if(err<bestErr){bestN=n;bestD=d;bestErr=err;}if(err<1e-10)break;}const g=gcd(bestN,bestD);bestN/=g;bestD/=g;if(bestErr>1e-8||bestD===1)return escapeHTML(formatNumber(value));return`<span class="pecahan"><span class="pembilang">${sign<0?'-':''}${bestN}</span><span class="garis-pecahan"></span><span class="penyebut">${bestD}</span></span>`;}
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b];}return a||1;}
async function pasteMatriks(){try{const text=await navigator.clipboard.readText();if(!text.trim())throw new Error('Clipboard kosong. Copy data matriks terlebih dahulu.');const rows=parseTSV(text);if(rows.length>MAX_SIZE||rows[0].length>MAX_SIZE)throw new Error('Maksimum ukuran aplikasi 1000 baris × 1000 kolom.');$('baris').value=rows.length;$('kolom').value=rows[0].length;if($('mode').value==='inverse'&&rows.length!==rows[0].length)$('mode').value='rref';buatMatriks();const editor=$('matriks').querySelector('.editor-tsv');if(editor)editor.value=rows.map(row=>row.join('\t')).join('\n');else [...document.querySelectorAll('.input-matriks')].forEach((input,i)=>input.value=String(rows.flat()[i]));showMessage(`Paste berhasil: ${rows.length} × ${rows[0].length}.`,'success');}catch(err){showMessage(err.message||'Clipboard gagal dibaca. Gunakan Ctrl+V pada editor matriks besar atau input sel.','error');}}
async function copyHasil(){if(!lastResult)return;const matrixText=lastResult.matrix.map(row=>row.map(formatNumber).join('\t')).join('\n');try{await navigator.clipboard.writeText(matrixText);showMessage('Hasil matriks berhasil disalin.','success');}catch{const area=$('hasil').querySelector('.hasil-tsv');if(area){area.focus();area.select();showMessage('Clipboard browser tidak tersedia. Hasil TSV sudah dipilih untuk disalin manual.','error');}else showMessage('Clipboard tidak tersedia; salin hasil secara manual.','error');}}
function resetKalkulator(){$('baris').value=3;$('kolom').value=3;$('mode').value='rref';updateModeHelp();$('matriks').innerHTML='<div class="kosong">Tentukan ukuran matriks, kemudian klik <b>“Buat / Ubah Matriks”</b>.</div>';clearOutput();$('pesan').innerHTML='';}
