import {recognizeScoreImage} from './legacy/score-ocr.js';
export async function recognizeWithFallback(file,worker,onProgress=()=>{}){
 try{return await recognizeScoreImage(file,worker,onProgress)}catch(error){
  onProgress('표 전용 판독 실패 · 일반 문자 인식으로 다시 확인합니다.');
  await worker.reinitialize('kor+eng');await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:'',preserve_interword_spaces:'1'});
  const result=await worker.recognize(file);if(!result.data.text.trim())throw error;return result.data.text;
 }
}
