/* =========================================================
 * heart&body 顧客・トレーニング記録管理アプリ（UIモック）
 * サンプルデータ
 * すべて架空のデータです。実在の人物・記録とは関係ありません。
 * ========================================================= */

/** 今日を基準に日付文字列(YYYY-MM-DD)を返す */
function hbDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** 決定的な擬似ゆらぎ付きで体重・体脂肪率履歴を生成する（乱数不使用） */
function hbWeightSeries(base, bodyFatBase, days, step, trendPerMonth, seed) {
  const list = [];
  for (let i = days; i >= 0; i -= step) {
    const trend = -trendPerMonth * (i / 30);            // 過去ほど基準から離す
    const wave = Math.sin((i + seed) * 0.7) * 0.35;     // 日々の小さなゆらぎ
    const w = Math.round((base + trend + wave) * 10) / 10;
    // 体脂肪率は体重よりゆるやかに、少し違う位相で揺らす
    const fatWave = Math.sin((i + seed) * 0.4 + 1.3) * 0.5;
    const f = Math.round((bodyFatBase - trendPerMonth * 0.5 * (i / 30) + fatWave) * 10) / 10;
    list.push({ date: hbDate(i), weight: w, bodyFat: f });
  }
  return list;
}

const HB_DATA = {
  gym: {
    name: "heart&body",
    tagline: "心と体の変化を、一緒に記録する",
    trainer: "オーナートレーナー",
  },

  /* ---------------- 会員 ---------------- */
  members: [
    {
      id: "m01",
      name: "河野 美咲",
      kana: "こうの みさき",
      ageGroup: "30代",
      gender: "女性",
      joined: "2025-10-06",
      renewal: hbDate(-12),               // 12日後に更新
      plan: "月8回プラン",
      goal: "体力づくり・姿勢改善",
      status: "在籍",
      caution: "",
      adminNote: "運動習慣が定着してきた。フォームの声かけは短めが合う。",
      weights: hbWeightSeries(54.2, 26.8, 180, 2, 0.4, 3),
      lastWeightDetail: { bodyFat: 26.8, condition: "ふつう", sleep: 6.5, memo: "" },
      nextGoalShared:
        "次回はスクワットの姿勢を確認しながら、無理のない範囲で重量を調整します。",
      nextMemoAdmin: "スクワット40kg×8×3が目安。膝の向きを都度確認。",
      logs: [
        {
          date: hbDate(2),
          session: "下半身中心",
          condition: "良い",
          pain: "なし",
          exercises: [
            { name: "スクワット", weight: 37.5, reps: 8, sets: 3 },
            { name: "レッグプレス", weight: 60, reps: 10, sets: 3 },
            { name: "ヒップスラスト", weight: 40, reps: 10, sets: 3 },
          ],
          sessionMemo: "全体的に安定。",
          sharedComment:
            "スクワットのしゃがみが深くなってきました。良い変化です。",
          adminMemo: "次回37.5→40kgを試す。腰の反りに注意。",
        },
        {
          date: hbDate(6),
          session: "上半身・体幹",
          condition: "ふつう",
          pain: "なし",
          exercises: [
            { name: "ベンチプレス", weight: 25, reps: 10, sets: 3 },
            { name: "ラットプルダウン", weight: 30, reps: 10, sets: 3 },
            { name: "プランク", weight: 0, reps: 45, sets: 3 },
          ],
          sessionMemo: "プランクは秒数で記録。",
          sharedComment: "背中の引く動きが上手になっています。",
          adminMemo: "肩がすくみやすい。合図を決めておく。",
        },
        {
          date: hbDate(10),
          session: "下半身中心",
          condition: "良い",
          pain: "なし",
          exercises: [
            { name: "スクワット", weight: 35, reps: 8, sets: 3 },
            { name: "ルーマニアンデッドリフト", weight: 30, reps: 10, sets: 3 },
          ],
          sessionMemo: "",
          sharedComment: "股関節の動きがなめらかになってきました。",
          adminMemo: "",
        },
      ],
      photos: [
        { id: "p1", date: hbDate(3), caption: "姿勢チェック（横）", shared: true, type: "body" },
        { id: "p2", date: hbDate(31), caption: "姿勢チェック（横）", shared: true, type: "body" },
        { id: "p3", date: hbDate(2), caption: "スクワット フォーム", shared: true, type: "form" },
        { id: "p4", date: hbDate(6), caption: "デッドリフト フォーム", shared: false, type: "form" },
      ],
      videos: [
        {
          id: "v1",
          date: hbDate(2),
          title: "スクワット フォーム動画",
          url: "https://example.com/videos/squat-form",
          caption: "しゃがむ深さを一緒に確認しましょう。",
          shared: true,
        },
        {
          id: "v2",
          date: hbDate(20),
          title: "ヒップスラスト 解説",
          url: "https://example.com/videos/hip-thrust",
          caption: "骨盤の動きの参考にしてください。",
          shared: true,
        },
      ],
    },
    {
      id: "m02",
      name: "佐伯 健一",
      kana: "さえき けんいち",
      ageGroup: "50代",
      gender: "男性",
      joined: "2024-06-17",
      renewal: hbDate(-5),
      plan: "月4回プラン",
      goal: "健康維持・腰痛予防",
      status: "在籍",
      caution: "腰椎ヘルニアの既往あり。前屈系の種目は可動域を制限する。",
      adminNote: "重量より動きの質を優先。本人も納得済み。",
      weights: hbWeightSeries(78.4, 24.1, 180, 4, 0.3, 11),
      lastWeightDetail: { bodyFat: 24.1, condition: "ふつう", sleep: 6, memo: "" },
      nextGoalShared: "次回は背中の種目を中心に、腰に負担のない範囲で進めます。",
      nextMemoAdmin: "デッドリフト系は当面回避。ヒンジはケーブルで代替。",
      logs: [
        {
          date: hbDate(4),
          session: "全身（腰配慮）",
          condition: "ふつう",
          pain: "腰に軽い張り",
          exercises: [
            { name: "レッグプレス", weight: 80, reps: 10, sets: 3 },
            { name: "チェストプレス", weight: 35, reps: 10, sets: 3 },
            { name: "シーテッドロー", weight: 40, reps: 10, sets: 3 },
          ],
          sessionMemo: "腰の張りは軽度。動作中の痛みなし。",
          sharedComment: "腰に気を配りながら、しっかり動けています。",
          adminMemo: "張りが続くようなら次回は強度を一段下げる。",
        },
      ],
      photos: [
        { id: "p5", date: hbDate(15), caption: "姿勢チェック（正面）", shared: true, type: "body" },
      ],
      videos: [],
    },
    {
      id: "m03",
      name: "三浦 智子",
      kana: "みうら ともこ",
      ageGroup: "60代",
      gender: "女性",
      joined: "2025-02-03",
      renewal: hbDate(-25),
      plan: "月4回プラン",
      goal: "膝への不安をなくして旅行を楽しむ",
      status: "在籍",
      caution: "右膝に変形性膝関節症。深いしゃがみ込みは避ける。",
      adminNote: "階段の上り下りが楽になったと本人談。良い流れ。",
      weights: hbWeightSeries(58.9, 30.2, 180, 5, 0.2, 7),
      lastWeightDetail: { bodyFat: 30.2, condition: "良い", sleep: 7, memo: "" },
      nextGoalShared: "次回も膝にやさしい範囲で、脚の力を少しずつ育てていきましょう。",
      nextMemoAdmin: "ボックススクワットの高さを1段下げられるか確認。",
      logs: [
        {
          date: hbDate(3),
          session: "下半身（膝配慮）",
          condition: "良い",
          pain: "なし",
          exercises: [
            { name: "ボックススクワット", weight: 10, reps: 10, sets: 3 },
            { name: "レッグエクステンション", weight: 15, reps: 12, sets: 2 },
            { name: "カーフレイズ", weight: 0, reps: 15, sets: 2 },
          ],
          sessionMemo: "膝の違和感なし。",
          sharedComment: "今日は動きがとても安定していました。",
          adminMemo: "",
        },
      ],
      photos: [],
      videos: [
        {
          id: "v3",
          date: hbDate(10),
          title: "自宅でできる膝まわりの体操",
          url: "https://example.com/videos/knee-care",
          caption: "無理のない回数で大丈夫です。",
          shared: true,
        },
      ],
    },
    {
      id: "m04",
      name: "高橋 蓮",
      kana: "たかはし れん",
      ageGroup: "20代",
      gender: "男性",
      joined: "2026-03-02",
      renewal: hbDate(-80),
      plan: "月8回プラン",
      goal: "筋力アップ・体づくり",
      status: "在籍",
      caution: "",
      adminNote: "伸び盛り。フォームが崩れる前に止める声かけを。",
      weights: hbWeightSeries(66.8, 15.3, 120, 3, -0.5, 5),
      lastWeightDetail: { bodyFat: 15.3, condition: "良い", sleep: 7.5, memo: "" },
      nextGoalShared: "次回はベンチプレスの重量を少しだけ上げてみます。",
      nextMemoAdmin: "BP 55kg×5×3を試す。肩甲骨の寄せを確認。",
      logs: [
        {
          date: hbDate(1),
          session: "押す日",
          condition: "良い",
          pain: "なし",
          exercises: [
            { name: "ベンチプレス", weight: 52.5, reps: 6, sets: 3 },
            { name: "ショルダープレス", weight: 30, reps: 8, sets: 3 },
            { name: "ディップス", weight: 0, reps: 10, sets: 3 },
          ],
          sessionMemo: "",
          sharedComment: "押す力が着実についてきています。",
          adminMemo: "",
        },
      ],
      photos: [
        { id: "p6", date: hbDate(1), caption: "ベンチプレス フォーム", shared: true, type: "form" },
      ],
      videos: [],
    },
    {
      id: "m05",
      name: "安東 由紀",
      kana: "あんどう ゆき",
      ageGroup: "40代",
      gender: "女性",
      joined: "2025-08-25",
      renewal: hbDate(-18),
      plan: "月8回プラン",
      goal: "体型維持・肩こり改善",
      status: "在籍",
      caution: "肩こりが強い日は上半身の高重量を控える。",
      adminNote: "在宅勤務が続くと肩が重くなる傾向。ストレッチ多め。",
      weights: hbWeightSeries(52.6, 27.5, 180, 3, 0.1, 9),
      lastWeightDetail: { bodyFat: 27.5, condition: "ふつう", sleep: 6, memo: "" },
      nextGoalShared: "次回は肩まわりをほぐしてから、背中の種目を進めます。",
      nextMemoAdmin: "首肩の状態を最初に確認。ストレッチ10分確保。",
      logs: [
        {
          date: hbDate(5),
          session: "上半身・ストレッチ",
          condition: "ふつう",
          pain: "肩に軽いこり",
          exercises: [
            { name: "ラットプルダウン", weight: 25, reps: 12, sets: 3 },
            { name: "フェイスプル", weight: 10, reps: 15, sets: 3 },
          ],
          sessionMemo: "ストレッチ中心に切り替え。",
          sharedComment: "肩まわりが少し軽くなったとのこと、よかったです。",
          adminMemo: "",
        },
      ],
      photos: [],
      videos: [],
    },
    {
      id: "m06",
      name: "児玉 大輔",
      kana: "こだま だいすけ",
      ageGroup: "30代",
      gender: "男性",
      joined: "2025-12-08",
      renewal: hbDate(-45),
      plan: "月4回プラン",
      goal: "運動不足の解消",
      status: "在籍",
      caution: "左肩に違和感が出ることがある。挙上系は角度に注意。",
      adminNote: "仕事が忙しい時期は来館間隔が空きやすい。",
      weights: hbWeightSeries(82.1, 25.9, 150, 6, 0.6, 13),
      lastWeightDetail: { bodyFat: 25.9, condition: "ふつう", sleep: 5.5, memo: "" },
      nextGoalShared: "次回は全身をバランスよく動かしていきましょう。",
      nextMemoAdmin: "左肩の可動域チェックから。OHPは様子見。",
      logs: [
        {
          date: hbDate(9),
          session: "全身",
          condition: "ふつう",
          pain: "左肩に軽い違和感",
          exercises: [
            { name: "ゴブレットスクワット", weight: 16, reps: 10, sets: 3 },
            { name: "チェストプレス", weight: 40, reps: 10, sets: 3 },
          ],
          sessionMemo: "肩は動作中問題なし。",
          sharedComment: "久しぶりでも体はよく動いていましたよ。",
          adminMemo: "間隔が空いた後は強度を1段下げて再開。",
        },
      ],
      photos: [],
      videos: [],
    },
    {
      id: "m07",
      name: "矢野 静江",
      kana: "やの しずえ",
      ageGroup: "60代",
      gender: "女性",
      joined: "2024-11-11",
      renewal: hbDate(-8),
      plan: "月4回プラン",
      goal: "転ばない体づくり",
      status: "在籍",
      caution: "血圧の薬を服用中。息を止める動作は避ける。",
      adminNote: "呼吸の声かけを毎セット行う。",
      weights: hbWeightSeries(50.3, 29.0, 180, 6, 0.1, 17),
      lastWeightDetail: { bodyFat: 29.0, condition: "良い", sleep: 7, memo: "" },
      nextGoalShared: "次回もバランスの練習を続けて、足元の安心感を育てましょう。",
      nextMemoAdmin: "片脚立位の秒数を記録。呼吸確認を忘れずに。",
      logs: [
        {
          date: hbDate(7),
          session: "バランス・下半身",
          condition: "良い",
          pain: "なし",
          exercises: [
            { name: "チェアスクワット", weight: 0, reps: 10, sets: 3 },
            { name: "片脚立位", weight: 0, reps: 30, sets: 2 },
          ],
          sessionMemo: "片脚立位は左右30秒ずつ。",
          sharedComment: "片脚で立てる時間が伸びています。大切な変化です。",
          adminMemo: "",
        },
      ],
      photos: [],
      videos: [],
    },
    {
      id: "m08",
      name: "首藤 光",
      kana: "しゅとう ひかる",
      ageGroup: "20代",
      gender: "女性",
      joined: "2026-05-18",
      renewal: hbDate(-40),
      plan: "月8回プラン",
      goal: "体を引き締めたい",
      status: "体験",
      caution: "",
      adminNote: "体験2回目。マシンの説明は丁寧に。",
      weights: hbWeightSeries(49.8, 24.4, 40, 4, 0.2, 21),
      lastWeightDetail: { bodyFat: 24.4, condition: "良い", sleep: 8, memo: "" },
      nextGoalShared: "次回はマシンの使い方をひとつずつ確認していきましょう。",
      nextMemoAdmin: "入会検討中。プラン説明の準備を。",
      logs: [
        {
          date: hbDate(8),
          session: "体験セッション",
          condition: "良い",
          pain: "なし",
          exercises: [
            { name: "レッグプレス", weight: 30, reps: 12, sets: 2 },
            { name: "ラットプルダウン", weight: 20, reps: 12, sets: 2 },
          ],
          sessionMemo: "初回体験。動きの癖を把握。",
          sharedComment: "初めてとは思えないくらい丁寧に動けていました。",
          adminMemo: "",
        },
      ],
      photos: [],
      videos: [],
    },
    {
      id: "m09",
      name: "岩崎 徹",
      kana: "いわさき とおる",
      ageGroup: "40代",
      gender: "男性",
      joined: "2024-02-05",
      renewal: hbDate(-120),
      plan: "月4回プラン",
      goal: "生活習慣の改善",
      status: "休会中",
      caution: "",
      adminNote: "転勤に伴い休会中。9月に再開予定の連絡あり。",
      weights: hbWeightSeries(75.6, 23.8, 180, 10, 0.2, 23),
      lastWeightDetail: { bodyFat: 23.8, condition: "ふつう", sleep: 6, memo: "" },
      nextGoalShared: "再開の際は、体の状態を確認しながらゆっくり始めましょう。",
      nextMemoAdmin: "再開時は測定からやり直し。",
      logs: [],
      photos: [],
      videos: [],
    },
    {
      id: "m10",
      name: "後藤 恵",
      kana: "ごとう めぐみ",
      ageGroup: "50代",
      gender: "女性",
      joined: "2025-04-14",
      renewal: hbDate(-2),
      plan: "月8回プラン",
      goal: "更年期以降の体力づくり",
      status: "在籍",
      caution: "",
      adminNote: "更新面談の日程を今週中に相談する。",
      weights: hbWeightSeries(60.7, 31.1, 180, 4, 0.3, 29),
      lastWeightDetail: { bodyFat: 31.1, condition: "ふつう", sleep: 6.5, memo: "" },
      nextGoalShared: "次回は下半身を中心に、心地よい疲れが残る程度で進めます。",
      nextMemoAdmin: "更新の意向確認。プラン変更の希望も聞く。",
      logs: [
        {
          date: hbDate(2),
          session: "下半身",
          condition: "ふつう",
          pain: "なし",
          exercises: [
            { name: "スクワット", weight: 20, reps: 10, sets: 3 },
            { name: "レッグカール", weight: 20, reps: 12, sets: 3 },
          ],
          sessionMemo: "",
          sharedComment: "続けて通えていること自体が大きな力になっています。",
          adminMemo: "",
        },
      ],
      photos: [
        { id: "p7", date: hbDate(2), caption: "姿勢チェック（横）", shared: false, type: "body" },
      ],
      videos: [],
    },
  ],

  /* ---------------- ダッシュボード用サマリー（サンプル固定値） ---------------- */
  summary: {
    totalMembers: 30,
    renewalsThisMonth: 4,
    weighToday: 12,
    weighMissing7d: 5,
  },

  /* 会員画面でログインしている想定の会員 */
  currentMemberId: "m01",

  /* 種目マスタ（トレーニングログの入力候補。設定画面で追加・削除できます） */
  exerciseCategories: ["下半身", "上半身（押す）", "上半身（引く）", "体幹", "その他"],
  exerciseMaster: [
    { name: "スクワット", category: "下半身" },
    { name: "ボックススクワット", category: "下半身" },
    { name: "ゴブレットスクワット", category: "下半身" },
    { name: "チェアスクワット", category: "下半身" },
    { name: "レッグプレス", category: "下半身" },
    { name: "レッグエクステンション", category: "下半身" },
    { name: "レッグカール", category: "下半身" },
    { name: "ヒップスラスト", category: "下半身" },
    { name: "ルーマニアンデッドリフト", category: "下半身" },
    { name: "カーフレイズ", category: "下半身" },
    { name: "片脚立位", category: "下半身" },
    { name: "ベンチプレス", category: "上半身（押す）" },
    { name: "チェストプレス", category: "上半身（押す）" },
    { name: "ショルダープレス", category: "上半身（押す）" },
    { name: "ディップス", category: "上半身（押す）" },
    { name: "デッドリフト", category: "上半身（引く）" },
    { name: "ラットプルダウン", category: "上半身（引く）" },
    { name: "シーテッドロー", category: "上半身（引く）" },
    { name: "フェイスプル", category: "上半身（引く）" },
    { name: "プランク", category: "体幹" },
    { name: "デッドバグ", category: "体幹" },
    { name: "ストレッチ", category: "その他" },
  ],
};
