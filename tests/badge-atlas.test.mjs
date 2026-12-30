import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {rankBadgeArt} from '../public/rank-badge-art.js';
import {achievementArt} from '../public/achievement-art.js';

test('추가한 JTFAG 뱃지 원본 파일의 내용이 일치한다',()=>{
  for(const [name,expected] of [['humour','5b6071b7f21d9432252dfd91d73cadf03ad7fb59'],['titles','49a0103e81798439897ab3a5d58accc2fe41e706']]){
    const bytes=readFileSync(new URL('../public/achievements/rank-'+name+'-atlas.webp',import.meta.url));
    assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');
    assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),expected);
  }
});
test('참새와 불사조 뱃지가 각 그림에 맞는 시트를 사용한다',()=>{
  for(const [id,sheet] of [['sparrow1','humour'],['sparrow2','humour'],['phoenix','titles']]){
    const html=achievementArt('badge',id);
    assert(html.includes('/achievements/rank-'+sheet+'-atlas.webp'));
    assert(html.includes('data-achievement-id="'+id+'"'));
    assert.match(html,/clip-path:polygon/);assert.match(html,/width="1086" height="1448"/);
  }
});
test('독수리 계열의 원본 시트와 크기 제한 해제를 유지한다',()=>{
  for(const [id,tier] of [['eagle1',''],['eagle2',''],['eagle3',''],['eagle5',''],['eagles','브론즈'],['eagles','실버'],['eagles','골드']]){
    const html=rankBadgeArt(id,tier);assert(html);
    assert(html.includes('/achievements/rank-atlas.webp'));assert(html.includes('jtfag-art'));
    assert(html.includes('max-height:none'));
  }
  assert.equal(rankBadgeArt('not-a-badge'),'');
});
