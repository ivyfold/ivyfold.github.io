// All timestamps are in seconds. Focus is [x, y, zoom increment] in screen
// coordinates. Tap times are relative to the start of the recording.
function script(slug, ja) {
  const text = (jp, en) => ja ? jp : en;
  switch (slug) {
    case "leafia": return [
      { screen:5, seconds:5.8, focus:[.46,.44,.19],
        title:text("植物一覧","Plants"), action:text("写真で鉢を見分ける","Find a plant by photo"),
        cues:[[0,text("うちの植物を、写真でひとつずつ。","Your plants, one photo at a time.")],
          [3.55,text("今日のお世話を見てみよう。","What needs care today?")]] },
      { screen:0, seconds:5.85, film:"/assets/signal/watering.mp4", lead:1.05, length:4,
        title:text("今日のお世話","Today’s care"), action:text("水やりや肥料を記録する","Log water and fertilizer"),
        taps:[[.43,.821,.372],[2.10,.811,.127]],
        cues:[[0,text("今日、水やりするのは2鉢。","Two plants need water today.")],
          [1.66,text("パキラに水やり。残りはあと1鉢。","Money tree watered. One left.")],
          [3.24,text("間違えたときは、すぐに取り消し。","A tap too soon? Just undo.")]] },
      { screen:3, seconds:4.65, focus:[.53,.34,.32],
        title:text("カレンダー","Calendar"), action:text("予定と履歴を日付で見る","Check plans and past care"),
        cues:[[0,text("次の水やりはいつ？","When is the next watering?")],
          [2.12,text("お世話の予定も、履歴も、ひと月ずつ。","See a month of care at a glance.")]] },
      { screen:1, seconds:5.2, focus:[.14,.5,.45],
        title:text("統計","Statistics"), action:text("今月の達成率を確認する","Check your completion rate"),
        cues:[[0,text("今月のお世話は、どれくらいできた？","How did this month go?")],
          [2.36,text("達成率と水やりの間隔を振り返る。","Review care and watering intervals.")]] },
    ];
    case "loadnote": return [
      { screen:4, seconds:5.8, focus:[.14,.19,.29],
        title:text("種目選択","Exercises"), action:text("名前や部位から探す","Find by name or muscle"),
        cues:[[0,text("今日、どこを鍛える？","What are you training today?")],
          [3.15,text("部位や名前から、種目を選ぶ。","Pick by muscle group or name.")]] },
      { screen:0, seconds:6.8, film:"/assets/signal/sets.mp4", lead:.82, length:158/30,
        title:text("セット記録","Log sets"), action:text("重さと回数を入力する","Enter weight and reps"),
        taps:[[1.83,.5,.449],[2.73,.5,.449]],
        cues:[[0,text("シーテッドロー、38 kg × 8回。","Seated row, 38 kg × 8 reps.")],
          [2.6,text("追加をタップして、1セット。","Tap Add to log a set.")],
          [3.77,text("同じ重さでもう1セット。","Same weight, one more set.")]] },
      { screen:1, seconds:8, film:"/assets/signal/copy.mp4", poster:"/assets/signal/copy.jpg", lead:.86, length:6.5,
        title:text("今日にコピー","Copy a lift"), action:text("前回の種目を追加する","Reuse a previous exercise"),
        gridTitle:text("カレンダー","Calendar"), gridAction:text("その日の種目を振り返る","Review a workout"),
        taps:[[1.47,.316,.803],[2.80,.684,.570]],
        cues:[[0,text("前回のベンチプレスを開いて、","Open your last bench press.")],
          [2.42,text("今日の記録にそのままコピー。","Copy it into today’s workout.")],
          [5.26,text("42 kg × 8回を追加。","Add 42 kg × 8 reps.")]] },
      { screen:2, seconds:5.4, focus:[.43,.49,.38],
        title:text("重量の推移","Progress"), action:text("最高重量の伸びを追う","Track your heaviest lifts"),
        cues:[[0,text("最高重量は、どこまで伸びた？","How much more can you lift?")],
          [2.46,text("積み重ねた変化をグラフで見る。","Follow your gains over time.")]] },
    ];
    case "widgetplay": return [
      { screen:0, seconds:5.8, focus:[.25,.28,.24],
        title:text("ゲーム一覧","Library"), action:text("9つのゲームから選ぶ","Choose from nine games"),
        cues:[[0,text("ちょっとした空き時間、何して遊ぶ？","A minute to spare?")],
          [3.3,text("今日は数字当てに挑戦。","Let’s try a number puzzle.")]] },
      { screen:6, seconds:8.5, film:"/assets/signal/guessing.mp4", lead:.9, length:6.8,
        title:text("数字当て","Guess"), action:text("ヒントから3桁を推理する","Crack the three-digit code"),
        taps:[[.633,.5,.914],[1.9,.147,.793],[2.93,.493,.793],[3.93,.669,.793],[4.967,.5,.914]],
        cues:[[0,text("まずは「246」で判定。","First guess, 246.")],
          [1.88,text("数字は1つ合っていて、位置は違う。","One right digit, wrong place.")],
          [4.54,text("次は「023」。","Try 023.")],
          [6.13,text("3つとも正解！","All three correct!")]] },
      { screen:2, seconds:5.2, focus:[.43,.23,.32],
        title:text("ナンプレ","Sudoku"), action:text("ホーム画面でマスを埋める","Play on your Home Screen"),
        cues:[[0,text("ナンプレは、ホーム画面でも。","Sudoku on your Home Screen.")],
          [2.5,text("空いた時間に、ひとマスずつ。","Fill a square whenever you like.")]] },
      { screen:1, seconds:5, focus:[.5,.43,.28],
        title:"2048", action:text("同じ数字を重ねていく","Merge matching tiles"),
        cues:[[0,text("同じ数字を重ねると、倍の数字に。","Match two tiles to double them.")],
          [2.4,text("どこまで大きくできる？","How high can you go?")]] },
    ];
    case "yolkaboo": return [
      { screen:3, seconds:5.8, focus:[.48,.29,.32],
        title:text("ガレージ","Garage"), action:text("配達に使うカートを選ぶ","Choose your kart"),
        cues:[[0,text("今日の荷物は、たまごひとつ。","Your cargo is a single egg.")],
          [3.45,text("相棒のカートを選んで、出発。","Pick a kart and set off.")]] },
      { screen:0, seconds:5.1, focus:[.45,.51,.53],
        title:text("ハードル","Hurdles"), action:text("たまごを跳ね上げる","Bounce the egg over"),
        cues:[[0,text("行く手にハードル。","A hurdle ahead.")],
          [2.1,text("たまごを跳ね上げて、乗り越えよう。","Bounce the egg over it.")]] },
      { screen:1, seconds:5.2, focus:[.55,.43,.42],
        title:text("ジャンプ","Jump"), action:text("助走をつけて谷を越える","Race across the gap"),
        cues:[[0,text("次は、深い谷。","Next, a deep ravine.")],
          [2.1,text("助走をつけて、一気にジャンプ！","Build up speed and jump!")]] },
      { screen:4, seconds:5.4, focus:[.38,.32,.24],
        title:text("デイリー","Daily run"), action:text("日替わりコースに挑む","Try a new course each day"),
        cues:[[0,text("明日は、また違うコースへ。","A different course tomorrow.")],
          [2.55,text("たまごを無事に届けられる？","Can you deliver the egg intact?")]] },
    ];
    default: return [];
  }
}

const eps=1e-9;
const ramp=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
const ease=x=>x*x*(3-2*x);
export function createTour(room, lang, pendingSummary) {
  const chapters=room.previewStatus
    ? [{ seconds:12, cues:[[0,pendingSummary]] }]
    : script(room.slug,lang==="ja");
  let total=0;
  const starts=chapters.map(s=>{const t=total;total=Math.round(1000*(total+s.seconds))/1000;return t});
  function frame(time){
    const t=Math.max(0,Math.min(time,total));
    let index=0;
    while(index<starts.length-1&&t>=starts[index+1])index++;
    const part=chapters[index],local=t-starts[index],tail=part.seconds-local;
    const clipTime=part.film===undefined?null:Math.min(part.length,Math.max(0,local-part.lead));
    const inFilm=clipTime!==null&&local>=part.lead-eps&&clipTime<part.length-eps;
    const cue=part.cues.reduce((prev,[at,text])=>local>=at-eps?text:prev,'');
    const tap=(part.taps||[]).find(([at])=>clipTime>=at-.18-eps&&clipTime<at+.50-eps);
    // On entry the frame crystallises first, followed by a rising scan of
    // the display. Between chapters the luminous chassis stays in place.
    const build=ease(ramp(t,0,1.82))*ease(ramp(total-t,0,.95));
    const reveal=index===0?ramp(t,.85,2.23):ramp(local,0,.68);
    const retain=index===chapters.length-1?ramp(tail,.39,1.08):ramp(tail,0,.46);
    const scan=Math.min(reveal,retain);
    const zoom=ease(ramp(local,index===0?2.65:.85,part.seconds-.95))*ease(ramp(tail,.38,1.13));
    return {t,index,local,part,clipTime,inFilm,cue,build,scan,zoom,
      tap:tap&&{x:tap[1],y:tap[2],progress:ramp(clipTime,tap[0]-.18,tap[0]+.50)},
      angle:(index%2?-1:1)*((7+19*(1-scan))*Math.cos(Math.PI*local/part.seconds))+
        (index===0?18:0)*(1-build),
      lift:Math.sin(t*1.76)*.006+.028*(1-build),
      scale:.992+.023*Math.sin(local/part.seconds*Math.PI)-.095*(1-build)};
  }
  return {chapters,starts,total,frame};
}

// The two additional close-ups belong to the demos, not the product gallery.
export function showcaseScreens(room, screens, lang) {
  if (room.previewStatus) return [];
  const ja=lang==="ja";
  if (room.slug==="loadnote") return [...screens, {
    src:"/assets/signal/edit.png",
    alt:ja?"セットの重量と回数の編集画面":"Set editor in Japanese",
    caption:ja?"記録の編集":"Edit a set",
    description:ja?"鉛筆マークから、過去のセットの重量や回数を変更できます。"
      :"Tap the pencil to change the weight or reps of a previous set.",
  }];
  if (room.slug==="widgetplay") return [...screens, {
    src:"/assets/signal/guessing.jpg",
    alt:ja?"数字当ての判定画面":"Number guessing game in Japanese",
    caption:ja?"数字当て":"Guess the number",
    description:ja?"3桁の数字を入力。数字と位置の両方が合えば EAT、数字だけなら BITE です。"
      :"Guess three digits. EAT means a digit is in the right place. BITE means it belongs somewhere else.",
  }];
  return screens;
}
