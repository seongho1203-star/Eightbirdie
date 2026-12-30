import {detectScoreGrid,readScoreGrid,numberInk} from './table-ocr.js';
const languages=new WeakMap();
export async function recognizeScoreImage(file,worker,onProgress=()=>{}){
 const bitmap=await createImageBitmap(file),source=document.createElement('canvas'),ratio=Math.min(1,2600/Math.max(bitmap.width,bitmap.height));source.width=Math.round(bitmap.width*ratio);source.height=Math.round(bitmap.height*ratio);source.getContext('2d').drawImage(bitmap,0,0,source.width,source.height);bitmap.close();
 const ctx=source.getContext('2d',{willReadFrequently:true}),pixels=ctx.getImageData(0,0,source.width,source.height),grid=detectScoreGrid(pixels.data,source.width,source.height);
 const lang=grid?'kor':'kor+eng';if(languages.get(worker)!==lang){await worker.reinitialize(lang);languages.set(worker,lang)}
 if(!grid){await worker.setParameters({tessedit_pageseg_mode:'3',tessedit_char_whitelist:'',preserve_interword_spaces:'1'});return (await worker.recognize(source)).data.text}
 const masked=document.createElement('canvas');masked.width=source.width;masked.height=source.height;const cleaned=new ImageData(new Uint8ClampedArray(pixels.data),source.width,source.height);for(let i=0;i<cleaned.data.length;i+=4){let v=cleaned.data[i]*.299+cleaned.data[i+1]*.587+cleaned.data[i+2]*.114<180?0:255;cleaned.data[i]=cleaned.data[i+1]=cleaned.data[i+2]=v;cleaned.data[i+3]=255}masked.getContext('2d').putImageData(cleaned,0,0);
 return readScoreGrid({data:pixels.data,width:source.width,height:source.height},async(box,kind)=>{
  let ink=null;if(kind==='number'){const p=masked.getContext('2d').getImageData(box.left,box.top,box.width,box.height);ink=numberInk(p.data,p.width,p.height);if(ink){box={left:box.left+ink.left,top:box.top+ink.top,width:ink.right-ink.left+1,height:ink.bottom-ink.top+1}}}
  const scale=kind==='numbers'?2:3,canvas=document.createElement('canvas'),pad=20;canvas.width=box.width*scale+pad*2;canvas.height=box.height*scale+pad*2;let c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(kind==='name'?source:masked,box.left,box.top,box.width,box.height,pad,pad,box.width*scale,box.height*scale);
  const language=kind==='name'?'kor':'eng';if(languages.get(worker)!==language){await worker.reinitialize(language);languages.set(worker,language)}
  await worker.setParameters({tessedit_pageseg_mode:kind==='number'&&ink?.count===1?'10':'7',tessedit_char_whitelist:kind==='name'?'':'0123456789-+Oo ',preserve_interword_spaces:'1',user_defined_dpi:'300'});let text=(await worker.recognize(canvas)).data.text;
  if(kind==='number'&&!/\d/.test(text)){await worker.setParameters({tessedit_pageseg_mode:'8'});text=(await worker.recognize(canvas)).data.text}
  return ink?.negative?'-'+text.replace(/[-+\s]/g,''):text;
 },(done,total)=>onProgress('이름·홀별 타수 확인 '+done+'/'+total));
}
