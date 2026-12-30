// Mission definitions adapted from the club owner’s JTFAG source. No JTFAG data or service connections.
const mCount = (h, pred) => h.rel.reduce((n, v, i) => n + (pred(v, i) ? 1 : 0), 0);
const mRun = (h, pred) => { let run = 0, best = 0; h.rel.forEach((v, i) => { run = pred(v, i) ? run + 1 : 0; if (run > best) best = run; }); return best; };
const mHalf = (h, a) => h.par.slice(a, a + 9).reduce((t, p, i) => t + p + h.rel[a + i], 0);
const mGross = h => mHalf(h, 0) + mHalf(h, 9);
const mBirdie = h => mCount(h, v => v < 0);
const mStrokes = (h, pred) => h.rel.reduce((n, v, i) => n + (pred(v, i) ? h.par[i] + v : 0), 0);

export const SPECIAL_MISSION_DEFS = [
    { id: 'holeInOne', text: '홀인원', pts: 20, how: '한 홀을 1타로 마무리',
      count: h => mCount(h, (v, i) => h.par[i] + v === 1) },
    { id: 'albatross', text: '알바트로스', pts: 20, how: '한 홀에서 파보다 3타 적게 · 홀인원 제외',
      count: h => mCount(h, (v, i) => v === -3 && h.par[i] + v > 1) },
    { id: 'eagle', text: '이글', pts: 10, how: '한 홀에서 파보다 2타 적게 · 홀인원 제외',
      count: h => mCount(h, (v, i) => v === -2 && h.par[i] + v > 1) },
    { id: 'cycleBirdie', text: '사이클링 버디', pts: 10, how: '파3 · 파4 · 파5 홀에서 모두 버디 이상 · 라운드당 1회',
      count: h => [3, 4, 5].every(p => h.par.some((q, i) => q === p && h.rel[i] < 0)) ? 1 : 0 }
];

export const MISSION_DEFS = [
    { id: 'par3', fair: true, lv: 1, w: 2, text: '파 3개 이상', how: '파 이하(버디 포함) 홀 3개 이상',
      judge: h => { const n = mCount(h, v => v <= 0); return { ok: n >= 3, got: `파 이하 ${n}개` }; } },
    { id: 'noTriple', lv: 1, w: 2, text: '트리플 보기 없이', how: '트리플 보기 이상 홀 없이 18홀 마무리',
      judge: h => { const n = mCount(h, v => v >= 3); return { ok: n === 0, got: `트리플 이상 ${n}개` }; } },
    { id: 'dbl4', lv: 1, w: 2, text: '더블보기 4개 이하', how: '더블보기 이상 홀 4개 이하',
      judge: h => { const n = mCount(h, v => v >= 2); return { ok: n <= 4, got: `더블보기 이상 ${n}개` }; } },
    { id: 'p3par2', lv: 2, w: 2, text: '파3에서 파 2개', how: '파3 홀에서 파 이하 2개 이상',
      judge: h => { const n = mCount(h, (v, i) => h.par[i] === 3 && v <= 0); return { ok: n >= 2, got: `파3 파 이하 ${n}개` }; } },
    { id: 'front42', lv: 2, w: 1, text: '전반 42타 이하', how: '앞 9홀 합계 42타 이하',
      judge: h => { const n = mHalf(h, 0); return { ok: n <= 42, got: `전반 ${n}타` }; } },
    { id: 'back42', lv: 2, w: 1, text: '후반 42타 이하', how: '뒤 9홀 합계 42타 이하',
      judge: h => { const n = mHalf(h, 9); return { ok: n <= 42, got: `후반 ${n}타` }; } },
    { id: 'bogey4', fair: true, lv: 2, w: 2, text: '4홀 연속 보기 이하', how: '보기 이하 홀 4개 연속',
      judge: h => { const n = mRun(h, v => v <= 1); return { ok: n >= 4, got: `최대 ${n}홀 연속` }; } },
    { id: 'birdie3', fair: true, lv: 3, w: 2, text: '버디 3개', how: '버디 이하(이글 포함) 홀 3개 이상',
      judge: h => { const n = mCount(h, v => v < 0); return { ok: n >= 3, got: `버디 ${n}개` }; } },
    { id: 'parRun4', fair: true, lv: 3, w: 2, text: '4홀 연속 파', how: '파 이하(버디 포함) 홀 4개 연속',
      judge: h => { const n = mRun(h, v => v <= 0); return { ok: n >= 4, got: `최대 ${n}홀 연속` }; } },
    { id: 'p5par3', fair: true, lv: 3, w: 2, text: '파5에서 파 3개', how: '파5 홀에서 파 이하 3개 이상',
      judge: h => { const n = mCount(h, (v, i) => h.par[i] === 5 && v <= 0); return { ok: n >= 3, got: `파5 파 이하 ${n}개` }; } },
    { id: 'birdie1', fair: true, lv: 1, w: 2, text: '버디 1개 이상', how: '버디 이하(이글 포함) 홀 1개 이상',
      judge: h => { const n = mBirdie(h); return { ok: n >= 1, got: `버디 ${n}개` }; } },
    { id: 'par8', lv: 2, w: 2, text: '파 8개 이상', how: '파 이하(버디 포함) 홀 8개 이상',
      judge: h => { const n = mCount(h, v => v <= 0); return { ok: n >= 8, got: `파 이하 ${n}개` }; } },
    { id: 'gross89', lv: 2, w: 2, text: '89타 이하', how: '18홀 합계 89타 이하',
      judge: h => { const n = mGross(h); return { ok: n <= 89, got: `${n}타` }; } },
    { id: 'last3', fair: true, lv: 2, w: 2, text: '마지막 3홀 보기 이하', how: '16·17·18번 홀 모두 보기 이하',
      judge: h => { const n = h.rel.slice(15).filter(v => v <= 1).length; return { ok: n === 3, got: `마지막 3홀 중 ${n}홀 보기 이하` }; } },
    { id: 'p5bogey', fair: true, lv: 3, w: 2, text: '파5 홀 모두 보기 이하', how: '파5 홀 전부 보기 이하',
      judge: h => { const all = mCount(h, (v, i) => h.par[i] === 5), n = mCount(h, (v, i) => h.par[i] === 5 && v <= 1); return { ok: all > 0 && n === all, got: `파5 ${all}홀 중 ${n}홀 보기 이하` }; } },
    { id: 'opener', lv: 1, w: 2, text: '첫 홀 보기 이하', how: '1번 홀 보기 이하',   // 69% (78·100·56·44)
      judge: h => { const n = h.par[0] + h.rel[0]; return { ok: h.rel[0] <= 1, got: `1번 홀 ${n}타(파${h.par[0]})` }; } },
    { id: 'p4par3', lv: 1, w: 2, text: '파4에서 파 3개 이상', how: '파4 홀에서 파 이하 3개 이상',   // 67% (78·100·44·44)
      judge: h => { const n = mCount(h, (v, i) => h.par[i] === 4 && v <= 0); return { ok: n >= 3, got: `파4 파 이하 ${n}개` }; } },
    { id: 'bogeyRun6', lv: 1, w: 2, text: '6홀 연속 보기 이하', how: '보기 이하 홀 6개 연속',   // 72% (67·89·78·56)
      judge: h => { const n = mRun(h, v => v <= 1); return { ok: n >= 6, got: `최대 ${n}홀 연속` }; } },
    { id: 'halfPar2', lv: 1, w: 2, text: '전·후반 각각 파 2개 이상', how: '앞 9홀·뒤 9홀에서 각각 파 이하 2개 이상',   // 72% (89·100·67·33)
      judge: h => { const a = mCount(h, (v, i) => i < 9 && v <= 0), b = mCount(h, (v, i) => i >= 9 && v <= 0); return { ok: a >= 2 && b >= 2, got: `전반 파 ${a}개 · 후반 파 ${b}개` }; } },
    { id: 'noDblRun', lv: 2, w: 2, text: '더블보기 이상 연속 없음', how: '더블보기 이상 홀이 두 홀 연달아 나오지 않게',   // 50% (67·67·56·11)
      judge: h => { const n = mRun(h, v => v >= 2); return { ok: n <= 1, got: `더블보기 이상 최대 ${n}홀 연속` }; } },
    { id: 'backBetter', fair: true, lv: 2, w: 2, text: '후반 타수가 전반보다 적게', how: '뒤 9홀 합계가 앞 9홀 합계보다 적게(동타는 실패)',   // 50% (22·56·56·67)
      judge: h => { const a = mHalf(h, 0), b = mHalf(h, 9); return { ok: b < a, got: `전반 ${a}타 · 후반 ${b}타` }; } },
    { id: 'p3bogey', lv: 2, w: 2, text: '파3 홀 모두 보기 이하', how: '파3 홀 전부 보기 이하',   // 44% (44·67·44·22)
      judge: h => { const all = mCount(h, (v, i) => h.par[i] === 3), n = mCount(h, (v, i) => h.par[i] === 3 && v <= 1); return { ok: all > 0 && n === all, got: `파3 ${all}홀 중 ${n}홀 보기 이하` }; } },
    { id: 'parRun3', lv: 2, w: 2, text: '3홀 연속 파', how: '파 이하(버디 포함) 홀 3개 연속',   // 39% (44·44·56·11)
      judge: h => { const n = mRun(h, v => v <= 0); return { ok: n >= 3, got: `최대 ${n}홀 연속` }; } },
    { id: 'first3', fair: true, lv: 3, w: 2, text: '첫 3홀 모두 보기 이하', how: '1·2·3번 홀 모두 보기 이하',   // 28% (33·22·22·33)
      judge: h => { const n = h.rel.slice(0, 3).filter(v => v <= 1).length; return { ok: n === 3, got: `첫 3홀 중 ${n}홀 보기 이하` }; } },
    { id: 'bogeyRun9', fair: true, lv: 3, w: 2, text: '9홀 연속 보기 이하', how: '보기 이하 홀 9개 연속',   // 28% (22·44·22·22)
      judge: h => { const n = mRun(h, v => v <= 1); return { ok: n >= 9, got: `최대 ${n}홀 연속` }; } },
    { id: 'last3par2', fair: true, lv: 3, w: 2, text: '마지막 3홀 중 파 2개 이상', how: '16·17·18번 홀 중 파 이하 2개 이상',   // 28% (22·33·33·22)
      judge: h => { const n = h.rel.slice(15).filter(v => v <= 0).length; return { ok: n >= 2, got: `마지막 3홀 파 이하 ${n}개` }; } },
    { id: 'p5birdie', fair: true, lv: 3, w: 2, text: '파5에서 버디', how: '파5 홀에서 버디 이하 1개 이상',   // 17% (11·33·11·11)
      judge: h => { const n = mCount(h, (v, i) => h.par[i] === 5 && v < 0); return { ok: n >= 1, got: `파5 버디 ${n}개` }; } },
    { id: 'parSet', lv: 1, w: 2, text: '파 풀세트', how: '파3·파4·파5에서 각각 파 이하 1개 이상',   // 78%
      judge: h => { const ns = [3, 4, 5].map(p => mCount(h, (v, i) => h.par[i] === p && v <= 0)); return { ok: ns.every(n => n >= 1), got: `파3 ${ns[0]}개 · 파4 ${ns[1]}개 · 파5 ${ns[2]}개` }; } },
    { id: 'startFinish', lv: 3, w: 2, text: '좋은 시작과 마무리', how: '1·18번 홀 모두 보기 이하',   // 33%
      judge: h => { const a = h.rel[0], b = h.rel[17]; return { ok: a <= 1 && b <= 1, got: `1번 홀 ${h.par[0] + a}타 · 18번 홀 ${h.par[17] + b}타` }; } },
    { id: 'doubleClosing', lv: 3, w: 2, text: '더블 클로징', how: '9·18번 홀 모두 파 이하',   // 13%
      judge: h => { const a = h.rel[8], b = h.rel[17]; return { ok: a <= 0 && b <= 0, got: `9번 홀 ${h.par[8] + a}타 · 18번 홀 ${h.par[17] + b}타` }; } },
    { id: 'p4Defense', lv: 3, w: 2, text: '파4 방어', how: '파4에서 더블보기 이상 홀 1개 이하',   // 25%
      judge: h => { const n = mCount(h, (v, i) => h.par[i] === 4 && v >= 2); return { ok: n <= 1, got: `파4 더블보기 이상 ${n}개` }; } },
    { id: 'averageBreak', fair: true, average: true, lv: 3, w: 2, text: '내 평균 돌파', how: '수령 시 최근 5경기 평균(내림)보다 3타 이상 적게',   // 15%(5경기 평균 기준, 이전 3경기 기준 18%) · 이미 본인 평균 기준이므로 별 추가 보정 없음
      judge: (h, o, rec) => { const n = mGross(h), target = rec.avg - 3; return { ok: n <= target, got: `${n}타 · 기준 평균 ${rec.avg}타 · 목표 ${target}타 이하` }; } },
    { id: 'backRestart', lv: 2, w: 2, text: '후반 재출발', how: '10·11·12번 홀 모두 보기 이하',   // 48%
      judge: h => { const n = h.rel.slice(9, 12).filter(v => v <= 1).length; return { ok: n === 3, got: `10~12번 홀 중 ${n}홀 보기 이하` }; } },
    { id: 'tPar6', lv: 1, w: 2, who: true, text: '{T} 파 6개 이상', how: '대상 멤버가 파 이하(버디 포함) 홀 6개 이상',
      judge: (h, o) => { const n = mCount(o, v => v <= 0); return { ok: n >= 6, got: `{T} 파 이하 ${n}개` }; } },
    { id: 'tGross89', lv: 2, w: 2, who: true, text: '{T} 89타 이하', how: '대상 멤버가 18홀 합계 89타 이하',
      judge: (h, o) => { const n = mGross(o); return { ok: n <= 89, got: `{T} ${n}타` }; } },
    { id: 'tBirdie2', lv: 3, w: 2, who: true, text: '{T} 버디 2개 이상', how: '대상 멤버가 버디 이하(이글 포함) 홀 2개 이상',
      judge: (h, o) => { const n = mBirdie(o); return { ok: n >= 2, got: `{T} 버디 ${n}개` }; } },
    { id: 'vsBack', lv: 1, w: 2, who: true, text: '{T}보다 후반 타수 적게', how: '뒤 9홀 합계가 대상 멤버보다 적게(동타는 실패)',
      judge: (h, o) => { const a = mHalf(h, 9), b = mHalf(o, 9); return { ok: a < b, got: `후반 ${a}타 · {T} ${b}타` }; } },
    { id: 'vsGross', lv: 2, w: 2, who: true, text: '{T}보다 적은 타수', how: '18홀 합계가 대상 멤버보다 적게(동타는 실패)',
      judge: (h, o) => { const a = mGross(h), b = mGross(o); return { ok: a < b, got: `${a}타 · {T} ${b}타` }; } },
    { id: 'vsBirdie', lv: 3, w: 2, who: true, text: '{T}보다 버디 많이', how: '버디 개수가 대상 멤버보다 많게(같으면 실패)',
      judge: (h, o) => { const a = mBirdie(h), b = mBirdie(o); return { ok: a > b, got: `버디 ${a}개 · {T} ${b}개` }; } },
    { id: 'tDbl5', lv: 1, w: 2, who: true, text: '{T} 더블보기 5개 이하', how: '대상 멤버가 더블보기 이상 홀 5개 이하',   // 69%
      judge: (h, o) => { const n = mCount(o, v => v >= 2); return { ok: n <= 5, got: `{T} 더블보기 이상 ${n}개` }; } },
    { id: 'tBirdie1', lv: 1, w: 2, who: true, text: '{T} 버디 1개 이상', how: '대상 멤버가 버디 이하(이글 포함) 홀 1개 이상',   // 56%
      judge: (h, o) => { const n = mBirdie(o); return { ok: n >= 1, got: `{T} 버디 ${n}개` }; } },
    { id: 'tPar8', lv: 3, w: 2, who: true, text: '{T} 파 8개 이상', how: '대상 멤버가 파 이하(버디 포함) 홀 8개 이상',   // 28%
      judge: (h, o) => { const n = mCount(o, v => v <= 0); return { ok: n >= 8, got: `{T} 파 이하 ${n}개` }; } },
    { id: 'duo95', lv: 1, w: 2, who: true, text: '{T}와 둘 다 95타 이하', how: '나와 대상 멤버 모두 18홀 합계 95타 이하',   // 67%
      judge: (h, o) => { const a = mGross(h), b = mGross(o); return { ok: a <= 95 && b <= 95, got: `${a}타 · {T} ${b}타` }; } },
    { id: 'duoPar2', lv: 1, w: 2, who: true, text: '{T}와 같은 홀 파 2번', how: '같은 홀에서 둘 다 파 이하인 홀 2개 이상',   // 61%
      judge: (h, o) => { const n = mCount(h, (v, i) => v <= 0 && o.rel[i] <= 0); return { ok: n >= 2, got: `{T}와 함께 파 ${n}번` }; } },
    { id: 'duo180', lv: 2, w: 2, who: true, text: '{T}와 합계 180타 이하', how: '나와 대상 멤버의 18홀 합계를 더해 180타 이하',   // 50%
      judge: (h, o) => { const a = mGross(h), b = mGross(o); return { ok: a + b <= 180, got: `합계 ${a + b}타 (${a} + {T} ${b})` }; } },
    { id: 'duoBirdie', lv: 3, w: 2, who: true, text: '{T}와 둘 다 버디 1개 이상', how: '나와 대상 멤버 모두 버디 이하 홀 1개 이상',   // 35%
      judge: (h, o) => { const a = mBirdie(h), b = mBirdie(o); return { ok: a >= 1 && b >= 1, got: `버디 ${a}개 · {T} ${b}개` }; } },
    { id: 'duoRoles', lv: 1, w: 2, who: true, text: '{T}와 역할 분담', how: '나는 파3, 대상 멤버는 파5에서 각각 파 이하 1개 이상',   // 77%
      judge: (h, o) => { const a = mCount(h, (v, i) => h.par[i] === 3 && v <= 0), b = mCount(o, (v, i) => o.par[i] === 5 && v <= 0); return { ok: a >= 1 && b >= 1, got: `내 파3 파 이하 ${a}개 · {T} 파5 파 이하 ${b}개` }; } },
    { id: 'duoDefense', lv: 3, w: 2, who: true, text: '{T}와 동반 수비', how: '두 사람 모두 13~18번 홀에서 트리플 보기 이상 없이 마무리',   // 23%
      judge: (h, o) => { const a = h.rel.slice(12).filter(v => v >= 3).length, b = o.rel.slice(12).filter(v => v >= 3).length; return { ok: a === 0 && b === 0, got: `마지막 6홀 트리플 이상 ${a}개 · {T} ${b}개` }; } },
    { id: 'duoFinish', lv: 3, w: 2, who: true, text: '{T}와 동반 피니시', how: '두 사람 모두 18번 홀 보기 이하',   // 25%
      judge: (h, o) => { const a = h.par[17] + h.rel[17], b = o.par[17] + o.rel[17]; return { ok: h.rel[17] <= 1 && o.rel[17] <= 1, got: `18번 홀 ${a}타 · {T} ${b}타` }; } },
    { id: 'duoBirdie3', lv: 3, w: 2, who: true, text: '{T}와 버디 합작', how: '각자 버디 이하 1개 이상, 두 사람 합계 3개 이상',   // 10%
      judge: (h, o) => { const a = mBirdie(h), b = mBirdie(o); return { ok: a >= 1 && b >= 1 && a + b >= 3, got: `버디 ${a}개 · {T} ${b}개 · 합계 ${a + b}개` }; } },
    { id: 'duoClosingRoles', lv: 2, w: 2, who: true, text: '{T}와 마무리 분담', how: '나는 9번 홀, 대상 멤버는 18번 홀 보기 이하',   // 41%
      judge: (h, o) => { const a = h.par[8] + h.rel[8], b = o.par[17] + o.rel[17]; return { ok: h.rel[8] <= 1 && o.rel[17] <= 1, got: `내 9번 홀 ${a}타 · {T} 18번 홀 ${b}타` }; } },
    { id: 'duoShortPar', lv: 2, w: 2, who: true, text: '{T}와 숏홀 합작', how: '같은 파3 홀에서 두 사람 모두 파 이하 1번 이상',   // 53%
      judge: (h, o) => { const n = mCount(h, (v, i) => h.par[i] === 3 && v <= 0 && o.rel[i] <= 0); return { ok: n >= 1, got: `파3에서 {T}와 함께 파 이하 ${n}번` }; } },
    { id: 'vsHoles', lv: 2, w: 2, who: true, text: '{T}보다 이긴 홀 많이', how: '홀마다 타수를 견줘 이긴 홀이 진 홀보다 많게(같으면 실패)',   // 46%
      judge: (h, o) => { const w = mCount(h, (v, i) => v < o.rel[i]), l = mCount(h, (v, i) => v > o.rel[i]); return { ok: w > l, got: `이긴 홀 ${w} · 진 홀 ${l} ({T})` }; } },
    { id: 'vsDbl', lv: 2, w: 2, who: true, text: '{T}보다 더블보기 적게', how: '더블보기 이상 홀이 대상 멤버보다 적게(같으면 실패)',   // 46%
      judge: (h, o) => { const a = mCount(h, v => v >= 2), b = mCount(o, v => v >= 2); return { ok: a < b, got: `더블보기 이상 ${a}개 · {T} ${b}개` }; } },
    { id: 'vsPar', lv: 2, w: 2, who: true, text: '{T}보다 파 많이', how: '파 이하(버디 포함) 홀이 대상 멤버보다 많게(같으면 실패)',   // 45%
      judge: (h, o) => { const a = mCount(h, v => v <= 0), b = mCount(o, v => v <= 0); return { ok: a > b, got: `파 이하 ${a}개 · {T} ${b}개` }; } },
    { id: 'vsBy5', lv: 3, w: 2, who: true, text: '{T}보다 5타 이상 적게', how: '18홀 합계가 대상 멤버보다 5타 이상 적게',   // 31%
      judge: (h, o) => { const a = mGross(h), b = mGross(o); return { ok: a <= b - 5, got: `${a}타 · {T} ${b}타` }; } },
    { id: 'vsBoth', lv: 3, w: 2, who: true, text: '{T}에게 전·후반 모두 승리', how: '전반 9홀·후반 9홀 합계 모두 대상 멤버보다 적게(동타는 실패)',   // 23%
      judge: (h, o) => { const a1 = mHalf(h, 0), b1 = mHalf(o, 0), a2 = mHalf(h, 9), b2 = mHalf(o, 9); return { ok: a1 < b1 && a2 < b2, got: `전반 ${a1}·${b1} 후반 ${a2}·${b2} ({T})` }; } },
    { id: 'vsLast6', lv: 2, w: 2, who: true, text: '{T}와 막판 6홀 승부', how: '13~18번 홀 합계가 대상 멤버보다 적게(동타는 실패)',   // 44%
      judge: (h, o) => { const a = mStrokes(h, (v, i) => i >= 12), b = mStrokes(o, (v, i) => i >= 12); return { ok: a < b, got: `마지막 6홀 ${a}타 · {T} ${b}타` }; } },
    { id: 'vsShort', lv: 2, w: 2, who: true, text: '{T}와 숏홀 승부', how: '파3 홀 타수 합계가 대상 멤버보다 적게(동타는 실패)',   // 44%
      judge: (h, o) => { const a = mStrokes(h, (v, i) => h.par[i] === 3), b = mStrokes(o, (v, i) => o.par[i] === 3); return { ok: a < b, got: `파3 합계 ${a}타 · {T} ${b}타` }; } },
    { id: 'vsMiddle', lv: 2, w: 2, who: true, text: '{T}와 미들홀 승부', how: '파4 홀 타수 합계가 대상 멤버보다 적게(동타는 실패)',   // 47%
      judge: (h, o) => { const a = mStrokes(h, (v, i) => h.par[i] === 4), b = mStrokes(o, (v, i) => o.par[i] === 4); return { ok: a < b, got: `파4 합계 ${a}타 · {T} ${b}타` }; } },
    { id: 'vsLong', lv: 2, w: 2, who: true, text: '{T}와 롱홀 승부', how: '파5 홀 타수 합계가 대상 멤버보다 적게(동타는 실패)',   // 45%
      judge: (h, o) => { const a = mStrokes(h, (v, i) => h.par[i] === 5), b = mStrokes(o, (v, i) => o.par[i] === 5); return { ok: a < b, got: `파5 합계 ${a}타 · {T} ${b}타` }; } },
    { id: 'vsWinRun3', lv: 2, w: 2, who: true, text: '{T}에게 3홀 연속 승리', how: '3홀 연속 대상 멤버보다 적은 타수(동타는 연속 중단)',   // 40%
      judge: (h, o) => { const n = mRun(h, (v, i) => h.par[i] + v < o.par[i] + o.rel[i]); return { ok: n >= 3, got: `{T}에게 최대 ${n}홀 연속 승리` }; } }
];