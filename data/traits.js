/* ============================================================
   动物特征库（「猜猜我是谁」用）
   ------------------------------------------------------------
   - order : 判定顺序的候选池（问问题时按信息量挑，不按这个顺序）
   - traits: 每个特征一条，ask 是给孩子的问句
   - yes   : 每只动物「有」哪些特征；没列出的即为「没有」
             注：fur 指哺乳动物那种毛发；蚂蚁、蜜蜂等昆虫的细毛（刚毛）不计入，
                 否则「有毛吗」这道题会互相矛盾。
   改这里 = 出题与猜题同时生效，不需要动 js/ 里的代码。
   ============================================================ */
window.ANIMAL_TRAITS = {
  traits: {
    fur:       { label: "有毛",       ask: "它身上有像猫狗那样的毛吗？" },
    feather:   { label: "有羽毛",     ask: "它身上长着羽毛吗？" },
    scale:     { label: "有鳞片",     ask: "它身上有鳞片吗？" },
    shell:     { label: "有硬壳",     ask: "它身上有硬硬的壳吗？" },
    fly:       { label: "会飞",       ask: "它会飞吗？" },
    swim:      { label: "会游泳",     ask: "它会游泳吗？" },
    four_legs: { label: "四条腿",     ask: "它有四条腿吗？" },
    many_legs: { label: "腿很多",     ask: "它的腿有六条以上吗？" },
    lays_egg:  { label: "会下蛋",     ask: "它会下蛋吗？" },
    eat_meat:  { label: "吃肉",       ask: "它吃肉吗？" },
    eat_plant: { label: "吃植物",     ask: "它吃草、叶子或果子吗？" },
    big:       { label: "个子很大",   ask: "它比大人还大吗？" },
    cold:      { label: "住在很冷的地方", ask: "它住在很冷的地方吗？" },
    pattern:   { label: "有条纹或斑点", ask: "它身上有条纹或斑点吗？" },
    horn:      { label: "有角",       ask: "它头上有角吗？" },
    climb:     { label: "会爬树",     ask: "它会爬树吗？" },
    long_tail: { label: "尾巴很长",   ask: "它的尾巴很长吗？" },
    night:     { label: "夜里活动",   ask: "它喜欢在夜里出来吗？" },
    antler:    { label: "有分叉的鹿角", ask: "它头上有分叉的鹿角吗？" },
    bushy_tail:{ label: "尾巴又大又蓬", ask: "它的尾巴又大又蓬松吗？" },
    colorful:  { label: "颜色很鲜艳",  ask: "它的颜色很鲜艳吗？" },
    farm:      { label: "农场里常见",  ask: "它常常出现在农场里吗？" },
    sting:     { label: "会蜇人",      ask: "它会蜇人吗？" },
    walk_side: { label: "横着走",      ask: "它是横着走的吗？" },
    inflate:   { label: "会鼓起来",    ask: "它会把自己鼓成小球吗？" },
  },
  yes: {
    /* 森林 */
    panda:        ["fur", "four_legs", "eat_plant", "big", "pattern", "climb"],
    monkey:       ["fur", "four_legs", "eat_plant", "climb", "long_tail"],
    squirrel:     ["fur", "four_legs", "eat_plant", "climb", "long_tail", "bushy_tail"],
    hedgehog:     ["fur", "four_legs", "eat_meat", "night"],
    boar:         ["fur", "four_legs", "eat_plant", "eat_meat"],
    owl:          ["feather", "fly", "eat_meat", "night"],
    deer:         ["fur", "four_legs", "eat_plant", "horn", "antler"],
    spider:       ["many_legs", "eat_meat", "night"],
    snake:        ["scale", "eat_meat", "lays_egg", "long_tail"],
    "m-tiger":    ["fur", "four_legs", "eat_meat", "big", "pattern", "swim"],
    "m-bat":      ["fur", "fly", "eat_meat", "night"],
    parrot:       ["feather", "fly", "eat_plant", "pattern", "colorful"],
    peacock:      ["feather", "fly", "eat_plant", "pattern", "long_tail", "colorful"],
    butterfly:    ["fly", "many_legs", "lays_egg", "pattern", "colorful"],
    bee:          ["fly", "many_legs", "lays_egg", "pattern", "sting"],
    ant:          ["many_legs", "lays_egg"],
    ladybug:      ["fly", "many_legs", "lays_egg", "pattern"],
    cricket:      ["many_legs", "lays_egg", "night"],
    beetle:       ["fly", "many_legs", "lays_egg", "shell", "night"],

    /* 草原 */
    elephant:     ["fur", "four_legs", "eat_plant", "big"],
    giraffe:      ["fur", "four_legs", "eat_plant", "big", "pattern", "horn"],
    lion:         ["fur", "four_legs", "eat_meat", "big"],
    zebra:        ["fur", "four_legs", "eat_plant", "pattern"],
    rhino:        ["fur", "four_legs", "eat_plant", "big", "horn"],
    hippo:        ["fur", "four_legs", "eat_plant", "big", "swim"],
    cheetah:      ["fur", "four_legs", "eat_meat", "pattern"],
    buffalo:      ["fur", "four_legs", "eat_plant", "horn", "big", "swim"],
    antelope:     ["fur", "four_legs", "eat_plant", "horn"],
    "m-kangaroo": ["fur", "eat_plant", "long_tail", "big"],
    eagle:        ["feather", "fly", "eat_meat", "big"],
    pigeon:       ["feather", "fly", "eat_plant"],
    "e-chicken":  ["feather", "lays_egg", "eat_plant", "fly", "farm"],

    /* 海洋 */
    dolphin:      ["swim", "fur", "eat_meat"],
    whale:        ["swim", "fur", "eat_meat", "big"],
    shark:        ["swim", "scale", "eat_meat", "big"],
    octopus:      ["swim", "many_legs", "eat_meat", "night"],
    turtle:       ["swim", "scale", "lays_egg", "shell"],
    crab:         ["swim", "many_legs", "shell", "walk_side"],
    jellyfish:    ["swim", "many_legs"],
    puffer:       ["swim", "scale", "lays_egg", "inflate"],
    lobster:      ["swim", "many_legs", "shell"],
    seal:         ["swim", "fur", "eat_meat", "cold"],
    walrus:       ["swim", "fur", "eat_meat", "cold", "big"],

    /* 极地 */
    penguin:      ["swim", "feather", "lays_egg", "cold"],
    polarbear:    ["fur", "four_legs", "eat_meat", "big", "cold", "swim"],
    arcticfox:    ["fur", "four_legs", "eat_meat", "cold", "bushy_tail"],
    arcticwolf:   ["fur", "four_legs", "eat_meat", "cold"],
    reindeer:     ["fur", "four_legs", "eat_plant", "horn", "cold"],
    snowyowl:     ["feather", "fly", "eat_meat", "cold"],
    arctichare:   ["fur", "four_legs", "eat_plant", "cold"],

    /* 淡水 */
    carp:         ["swim", "scale", "lays_egg"],
    goldfish:     ["swim", "scale", "lays_egg", "colorful"],
    catfish:      ["swim", "scale", "lays_egg", "night"],
    clownfish:    ["swim", "scale", "lays_egg", "pattern"],
    swan:         ["feather", "fly", "swim", "eat_plant"],
    flamingo:     ["feather", "fly", "swim", "eat_meat", "pattern", "colorful"],
    "e-duck":     ["feather", "swim", "lays_egg", "fly", "farm"],
    "e-frog":     ["swim", "lays_egg", "eat_meat"],
    "e-crocodile":["scale", "eat_meat", "lays_egg", "four_legs", "swim", "big"],
  },
};
