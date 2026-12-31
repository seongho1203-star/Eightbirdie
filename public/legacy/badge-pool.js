// JTFAG achievement definitions, adapted to EightBirdie membership ranks.
export const BADGE_GROUPS=[
  {
    "id": "life",
    "title": "평생 기록",
    "sub": "한 번 달성하면 영원히 남습니다",
    "items": [
      {
        "id": "firstBirdie",
        "kind": "life",
        "tier": "bronze",
        "icon": "sparkle",
        "name": "첫 버디",
        "cond": "버디 1회",
        "desc": "라운드에서 처음으로 버디 기록"
      },
      {
        "id": "multiBirdie",
        "kind": "life",
        "tier": "silver",
        "icon": "double",
        "name": "멀티 버디",
        "cond": "한 라운드 버디 2개",
        "desc": "한 라운드에서 버디 2개 이상 기록"
      },
      {
        "id": "tripleBirdie",
        "kind": "life",
        "tier": "gold",
        "icon": "tripleBird",
        "name": "트리플 버디",
        "cond": "한 라운드 버디 3개",
        "desc": "한 라운드에서 버디 3개 이상 기록"
      },
      {
        "id": "audiPar",
        "kind": "life",
        "tier": "silver",
        "icon": "rings",
        "name": "아우디 파",
        "cond": "4홀 연속 파",
        "desc": "4개 홀 연속 파 기록"
      },
      {
        "id": "olympicPar",
        "kind": "life",
        "tier": "gold",
        "icon": "olympic",
        "name": "올림픽 파",
        "cond": "5홀 연속 파",
        "desc": "5개 홀 연속 파 기록"
      },
      {
        "id": "backToBack",
        "kind": "life",
        "tier": "gold",
        "icon": "b2b",
        "name": "백투백 버디",
        "cond": "2홀 연속 버디",
        "desc": "2개 홀 연속 버디 이하 기록"
      },
      {
        "id": "birdieRush",
        "kind": "life",
        "tier": "gold",
        "icon": "tripleBird",
        "name": "버디 러시",
        "cond": "3홀 연속 버디 이상",
        "desc": "한 라운드에서 3개 홀 연속 버디 이상 기록"
      },
      {
        "id": "half39",
        "kind": "life",
        "tier": "silver",
        "icon": "half",
        "name": "하프 30대",
        "cond": "9홀 39타 이하",
        "desc": "전반 또는 후반 9홀을 39타 이하로 마무리"
      },
      {
        "id": "noBogeyHalf",
        "kind": "life",
        "tier": "gold",
        "icon": "half",
        "name": "노보기 하프",
        "cond": "9홀 노보기",
        "desc": "전반 또는 후반 9홀을 모두 파 이상으로 마무리"
      },
      {
        "id": "cycleBirdie",
        "kind": "life",
        "tier": "gold",
        "icon": "bike",
        "name": "사이클링 버디",
        "cond": "파3·4·5 모두 버디",
        "desc": "한 라운드에서 파3 · 파4 · 파5 홀 모두 버디"
      },
      {
        "id": "break89",
        "kind": "life",
        "tier": "silver",
        "icon": "flag",
        "name": "89타 돌파",
        "cond": "89타 이하",
        "desc": "한 라운드 89타 이하 기록"
      },
      {
        "id": "noOnion",
        "kind": "life",
        "tier": "silver",
        "icon": "check",
        "name": "무양파 라운드",
        "cond": "양파 없는 라운드",
        "desc": "18홀 동안 양파(파의 2배 이상) 없이 마무리"
      },
      {
        "id": "parTen",
        "kind": "life",
        "tier": "gold",
        "icon": "shield",
        "name": "파 행진",
        "cond": "한 라운드 파 10개",
        "desc": "한 라운드에서 파 10개 이상 기록"
      },
      {
        "id": "single",
        "kind": "life",
        "tier": "gold",
        "icon": "target",
        "name": "싱글의 품격",
        "cond": "79타 이하",
        "desc": "한 라운드 79타 이하 기록"
      },
      {
        "id": "eagleShot",
        "kind": "life",
        "tier": "gold",
        "icon": "eagle",
        "name": "이글 헌터",
        "cond": "이글 1회",
        "desc": "홀에서 파보다 2타 적게 마무리"
      },
      {
        "id": "holeInOne",
        "kind": "life",
        "tier": "legend",
        "icon": "crown",
        "name": "기적의 사나이",
        "cond": "홀인원",
        "desc": "한 번에 홀컵에 넣은 기록"
      }
    ]
  },
  {
    "id": "tier",
    "title": "누적 단계",
    "sub": "브론즈 · 실버 · 골드로 올라갑니다",
    "items": [
      {
        "id": "birdies",
        "kind": "tier",
        "icon": "sparkle",
        "name": "버디 수집가",
        "unit": "버디",
        "count": "개",
        "steps": [
          3,
          10,
          30
        ],
        "desc": "통산 버디 개수"
      },
      {
        "id": "pars",
        "kind": "tier",
        "icon": "shield",
        "name": "철벽 방어",
        "unit": "파",
        "count": "개",
        "steps": [
          30,
          50,
          100
        ],
        "desc": "통산 파 개수"
      },
      {
        "id": "audis",
        "kind": "tier",
        "icon": "rings",
        "name": "아우디 수집가",
        "unit": "아우디 파",
        "count": "회",
        "steps": [
          1,
          3,
          5
        ],
        "desc": "통산 아우디 파(4홀 연속 파) 횟수"
      }
    ]
  },
  {
    "id": "title",
    "title": "시즌 타이틀",
    "sub": "지금 1위만 보유 · 빼앗길 수 있습니다",
    "items": [
      {
        "id": "avg1",
        "kind": "title",
        "icon": "bars",
        "name": "평균타수 1위",
        "desc": "올해 평균 타수가 가장 낮은 사람"
      },
      {
        "id": "best",
        "kind": "title",
        "icon": "trophy",
        "name": "최저타",
        "desc": "전체 기록 중 가장 낮은 타수 보유"
      },
      {
        "id": "birdie1",
        "kind": "title",
        "icon": "sparkle",
        "name": "버디 1위",
        "desc": "올해 버디 개수 1위"
      },
      {
        "id": "par1",
        "kind": "title",
        "icon": "shield",
        "name": "파 1위",
        "desc": "올해 파 개수 1위"
      },
      {
        "id": "par3",
        "kind": "title",
        "icon": "target",
        "name": "숏홀 스나이퍼",
        "desc": "올해 파3 홀 파 대비 평균 1위"
      },
      {
        "id": "par4",
        "kind": "title",
        "icon": "flag",
        "name": "파4 지배자",
        "desc": "올해 파4 홀 파 대비 평균 1위"
      },
      {
        "id": "par5",
        "kind": "title",
        "icon": "long",
        "name": "롱홀 헌터",
        "desc": "올해 파5 홀 파 대비 평균 1위"
      },
      {
        "id": "uptrend",
        "kind": "title",
        "icon": "up",
        "name": "상승세",
        "desc": "최근 경기 타수가 계속 줄어드는 중"
      },
      {
        "id": "rebound",
        "kind": "title",
        "icon": "rebound",
        "name": "극적 반전",
        "desc": "이번 차수에 직전 차수보다 타수를 가장 많이 줄임"
      },
      {
        "id": "rival",
        "kind": "title",
        "icon": "swords",
        "name": "영원의 라이벌",
        "desc": "올해 1:1 전적이 서로 가장 박빙인 사람끼리"
      }
    ]
  },
  {
    "id": "mission",
    "title": "미션",
    "sub": "라운드 미션 성공 기록",
    "items": [
      {
        "id": "mFirst",
        "kind": "life",
        "tier": "bronze",
        "icon": "target",
        "name": "첫 미션 성공",
        "cond": "미션 1회 성공",
        "desc": "라운드 미션을 처음으로 성공"
      },
      {
        "id": "mCollect",
        "kind": "tier",
        "icon": "check",
        "name": "미션 수집가",
        "unit": "미션 성공",
        "count": "회",
        "steps": [
          5,
          15,
          30
        ],
        "desc": "통산 미션 성공 횟수"
      },
      {
        "id": "mStreak",
        "kind": "life",
        "tier": "gold",
        "icon": "flame",
        "name": "3연속 성공",
        "cond": "3라운드 연속 모두 성공",
        "desc": "받은 미션 두 개를 모두 성공한 라운드가 3번 연속"
      },
      {
        "id": "mHard",
        "kind": "life",
        "tier": "gold",
        "icon": "trophy",
        "name": "도전자",
        "cond": "★★★ 미션 성공",
        "desc": "어려움(★★★) 미션 첫 성공"
      },
      {
        "id": "mAll",
        "kind": "life",
        "tier": "silver",
        "icon": "rings",
        "name": "올클리어",
        "cond": "우리 조 4명 모두 성공",
        "desc": "한 라운드에서 우리 조 4명이 모두 받은 미션을 다 성공"
      },
      {
        "id": "mKing",
        "kind": "title",
        "icon": "crown",
        "name": "미션왕",
        "desc": "올해 누적 획득 미션 포인트 1위 (멀리건·다시 뽑기로 쓴 포인트는 빼지 않음)"
      }
    ]
  },
  {
    "id": "tease",
    "title": "불명예 뱃지",
    "sub": "받고 싶지 않지만 모이는 뱃지",
    "items": [
      {
        "id": "donor",
        "kind": "title",
        "tier": "tease",
        "icon": "coin",
        "name": "기부왕",
        "desc": "올해 정산에서 돈을 가장 많이 잃은 사람"
      },
      {
        "id": "bombSquad",
        "kind": "title",
        "tier": "tease",
        "icon": "bomb",
        "name": "폭탄 처리반",
        "desc": "올해 양파 개수 1위"
      },
      {
        "id": "downtrend",
        "kind": "title",
        "tier": "tease",
        "icon": "down",
        "name": "하락세",
        "desc": "최근 경기 타수가 계속 늘어나는 중"
      },
      {
        "id": "swing",
        "kind": "title",
        "tier": "tease",
        "icon": "wave",
        "name": "기복왕",
        "desc": "올해 라운드별 타수 기복 최대"
      },
      {
        "id": "club100",
        "kind": "life",
        "tier": "tease",
        "icon": "hundred",
        "name": "100타 클럽",
        "cond": "100타 이상",
        "desc": "한 라운드 100타 이상 기록"
      },
      {
        "id": "birdieTax",
        "kind": "life",
        "tier": "tease",
        "icon": "bill",
        "name": "버디값",
        "cond": "버디 다음 홀 더블보기",
        "desc": "버디를 한 바로 다음 홀에서 더블보기 이상"
      },
      {
        "id": "coaster",
        "kind": "life",
        "tier": "tease",
        "icon": "coaster",
        "name": "롤러코스터",
        "cond": "전·후반 7타 차",
        "desc": "한 라운드에서 전반과 후반 타수가 7타 이상 차이"
      },
      {
        "id": "tripleSet",
        "kind": "life",
        "tier": "tease",
        "icon": "triple",
        "name": "트리플 콜렉터",
        "cond": "한 라운드 트리플 3개",
        "desc": "한 라운드에서 트리플 보기 이상 3개"
      },
      {
        "id": "onionHat",
        "kind": "life",
        "tier": "tease",
        "icon": "onion",
        "name": "양파 해트트릭",
        "cond": "한 라운드 양파 3개",
        "desc": "한 라운드에서 양파 3개 이상"
      },
      {
        "id": "mBreak",
        "kind": "life",
        "tier": "tease",
        "icon": "cross",
        "name": "미션 브레이커",
        "cond": "3라운드 연속 모두 실패",
        "desc": "받은 미션을 하나도 못 한 라운드가 3번 연속"
      }
    ]
  }
];

BADGE_GROUPS.find(g=>g.id==='life').items.push(
 {id:'phoenix1',kind:'life',tier:'bronze',icon:'flame',name:'불사조 등극',cond:'불사조 1회',desc:'처음으로 불사조 계급 달성'},
 {id:'phoenix2',kind:'life',tier:'silver',icon:'flame',name:'불사조 2연속',cond:'2경기 연속',desc:'2경기 연속 불사조 계급 달성'},
 {id:'phoenix3',kind:'life',tier:'gold',icon:'flame',name:'불사조 3연속',cond:'3경기 연속',desc:'3경기 연속 불사조 계급 달성'},
 {id:'phoenix5',kind:'life',tier:'legend',icon:'crown',name:'불사조 5연속',cond:'전설',desc:'5경기 연속 불사조 계급 달성'});
BADGE_GROUPS.find(g=>g.id==='tier').items.push({id:'phoenixes',kind:'tier',icon:'trophy',name:'불사조 단골',unit:'불사조',count:'회',steps:[3,5,10],desc:'통산 불사조 계급 횟수'});
BADGE_GROUPS.find(g=>g.id==='title').items.push({id:'upset',kind:'title',icon:'trending-up',name:'하극상',desc:'올해 직전 차수 상위 계급을 상대로 최다승'});
BADGE_GROUPS.find(g=>g.id==='tease').items.push(
 {id:'compost1',kind:'life',tier:'tease',icon:'leaf',name:'번데기 추락',cond:'번데기 1회',desc:'처음으로 번데기 계급'},
 {id:'compost2',kind:'life',tier:'tease',icon:'leaf',name:'번데기 2연속',cond:'2경기 연속',desc:'2경기 연속 번데기 계급'});
