export type Point = {
  id: string;
  name: string;
  scene: string;
  hint: string;
  buttonText: string;
  position: {
    top: string;
    left: string;
  };
  drops: {
    title: string;
    body: string;
  }[];
};

export type LotteryOutcome = {
  id: string;
  title: string;
  body: string;
};

export type DropEventKind = "reward" | "symbolic" | "feedback";

export type DropEvent = {
  id: string;
  kind: DropEventKind;
  title: string;
  desc: string;
};

export const MAP_POINTS: Point[] = [
  {
    id: "library",
    name: "图书馆",
    scene: "这里适合放下没有完成的焦虑和对效率的苛责。",
    hint: "今天你最想放下的一点“必须完美”是什么？",
    buttonText: "把这一点先放在书页缝里",
    position: { top: "77.3%", left: "75.6%" },
    drops: [
      {
        title: "Drop：折角纸条",
        body: "它提醒你，停一下也不会落后。",
      },
      {
        title: "Drop：页边留白",
        body: "你可以把呼吸，先写进这一小段留白里。",
      },
    ],
  },
  {
    id: "print",
    name: "打印点",
    scene: "这里适合放下重复修改、反复确认和“还不够好”的拉扯。",
    hint: "如果只保留最重要的一页，你想留下什么？",
    buttonText: "把反复删改先放下",
    position: { top: "89.3%", left: "67.4%" },
    drops: [
      {
        title: "Drop：轻薄纸屑",
        body: "它替你带走了多余的那一层负担。",
      },
      {
        title: "Drop：淡灰订书钉",
        body: "它把散开的思绪轻轻固定住了。",
      },
    ],
  },
  {
    id: "canteen",
    name: "食堂",
    scene: "这里适合放下“要立刻变好”的急迫，先让自己被日常接住。",
    hint: "你想把哪一种疲惫，先交给这一餐的温度？",
    buttonText: "把今天的疲惫先放在这里",
    position: { top: "45.6%", left: "76.3%" },
    drops: [
      {
        title: "Drop：一缕热气",
        body: "它说，先吃一口，再想明天。",
      },
      {
        title: "Drop：温热碗沿",
        body: "你的紧绷暂时有了一个安静落点。",
      },
    ],
  },
  {
    id: "passage",
    name: "通道 / 单车区",
    scene: "这里适合放下比较和追赶，把速度还给自己的节奏。",
    hint: "哪一种“别人都在前面”的声音，想先静一静？",
    buttonText: "把追赶感先停一会",
    position: { top: "34.7%", left: "43.5%" },
    drops: [
      {
        title: "Drop：经过耳边的风",
        body: "它把“来不及”吹得更远了一点。",
      },
      {
        title: "Drop：一枚车铃声",
        body: "你不必和任何人同时到达。",
      },
    ],
  },
];

export const DROP_SECTION = {
  title: "Drop",
  emptyHint: "点击点位后，轻轻放下一件事，系统会回应一个 Drop。",
};

export const LOTTERY_SECTION = {
  title: "轻量动作反馈",
  body: "完成动作后，系统将返回一次即时掉落反馈。",
  buttonText: "开始轻量抽取",
  drawingText: "正在生成掉落反馈...",
  note: "已完成一次轻量动作",
  emptyHint: "完成一次轻量动作后，这里会出现掉落反馈。",
};

export const LOTTERY_OUTCOMES: LotteryOutcome[] = [
  {
    id: "echo-card",
    title: "抽取结果：回声卡（占位）",
    body: "你收到了一句轻轻的回应，它更像一次回望，不是奖励。",
  },
  {
    id: "quiet-mark",
    title: "抽取结果：静默标记（占位）",
    body: "系统为你留下一个不张扬的记号，提醒你刚刚放下过。",
  },
  {
    id: "next-step",
    title: "抽取结果：微小下一步（占位）",
    body: "你得到一个很小的下一步建议：今天先完成最轻的那一件事。",
  },
];

export const DROP_EVENT_POOL_BY_NODE: Record<string, DropEvent[]> = {
  library: [
    {
      id: "library-reward-quiet-pass",
      kind: "reward",
      title: "静阅签",
      desc: "今天的安静与克制，为你换来一次温柔回响。",
    },
    {
      id: "library-symbolic-folded-page",
      kind: "symbolic",
      title: "一张折角书页",
      desc: "它替你收下了今天多余的那一点负担。",
    },
    {
      id: "library-feedback-echo",
      kind: "feedback",
      title: "图书馆回声",
      desc: "本次轻量动作已为这个节点留下了一次更轻的记录。",
    },
  ],
  default: [
    {
      id: "default-feedback",
      kind: "feedback",
      title: "节点回声",
      desc: "本次轻量动作已在当前节点留下记录。",
    },
  ],
};

export function getDropEventPoolForNode(nodeId: string): DropEvent[] {
  return DROP_EVENT_POOL_BY_NODE[nodeId] ?? DROP_EVENT_POOL_BY_NODE.default;
}
