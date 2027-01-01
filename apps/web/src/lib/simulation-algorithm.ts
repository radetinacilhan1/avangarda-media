import { context, type Factory } from "./simulation";
import { getAlgorithmCopy } from "./algorithm-interactive-copy";
import {
  ALGORITHM_DECISIONS,
  ALGORITHM_TOPIC_IDS,
  applyAlgorithmChoice,
  createInitialAlgorithmState,
  currentAlgorithmDecision,
  isAlgorithmChoiceAvailable,
  shouldRevealCapacity,
  startAlgorithmGame,
  totalAlgorithmAnalytics,
  type AlgorithmStory,
} from "./algorithm-interactive";

export const createAlgorithm: Factory = (lang) => {
  const c = getAlgorithmCopy(lang);
  let state = startAlgorithmGame(createInitialAlgorithmState());
  const labels = { ...c.analytics, completions: c.analytics.completionByFormat.analysis };
  const keys = [
    "views",
    "opens",
    "sourceOpens",
    "sharedWithoutSource",
    "comments",
    "shares",
    "saves",
    "reports",
    "exits",
    "completions",
  ];
  const story = (item: AlgorithmStory) => {
    const event = c.events[item.eventId];
    return {
      title: c.dayLabel + " " + item.day + " · " + c.topics[item.topicId].title,
      body: [
        c.formats[item.format],
        event.title,
        event.body,
        ...keys.map(
          (k) =>
            (k === "completions" ? c.analytics.completionByFormat[item.format] : labels[k]) +
            " " +
            item.analytics[k].toLocaleString(lang)
        ),
      ].join("\n"),
    };
  };
  return {
    title: c.gameTitle,
    type: c.typeLabel,
    total: ALGORITHM_DECISIONS.length,
    intro: [c.gameSubtitle, c.introTitle, c.introCopy],
    start: c.startLabel,
    context: context(c),
    note: c.disclaimer,
    meters: () => {
      const totals = totalAlgorithmAnalytics(state.stories);
      return [
        { label: c.metricTruth, value: state.metrics.truth },
        { label: c.metricReach, value: state.metrics.reach },
        { label: c.metricTrust, value: state.metrics.trust },
        { label: c.capacityTitle, value: state.metrics.capacity },
        ...keys.map((k) => ({ label: labels[k], value: totals[k] })),
      ];
    },
    scene: () => ({
      hideCapacity: !shouldRevealCapacity(state),
      stamp: c.analyticsLabel,
      posts: [null, ...state.stories].map((item: AlgorithmStory) => {
        const image = item?.topicId || state.draft.topicId || state.stories.at(-1)?.topicId || "public-space";
        const totals = item?.analytics || totalAlgorithmAnalytics(state.stories);
        const event = item?.eventId || state.lastEventId;
        return {
          image,
          title: c.topics[image].title,
          event: event && c.events[event].title,
          status: item
            ? c.dayLabel + " " + item.day + " · " + c.formats[item.format]
            : state.draft.topicId || !state.stories.length
            ? c.listingDraftLabel
            : c.listingPublishedLabel,
          stats: ["views", "comments", "shares"].map((k) => ({ label: c.analytics[k], value: totals[k] })),
        };
      }),
      topics: ALGORITHM_TOPIC_IDS.map((k) => ({
        title: c.topics[k].title,
        body: c.topicStatus[state.topicStatus[k]] + " · " + c.topics[k].body,
      })),
      reports: state.stories.map(story).reverse(),
    }),
    question() {
      const turn = currentAlgorithmDecision(state),
        day = c.days[turn.day],
        q = c.decisions[turn.id];
      const body = [day.pressure, q.body];
      if (shouldRevealCapacity(state)) body.push(c.capacityCopy);
      return {
        id: turn.id,
        phase: c.dayLabel + " " + turn.day + " · " + day.title,
        prompt: q.title,
        body,
        choices: turn.choiceIds.map((id) => ({
          id,
          ...c.choices[id],
          locked: isAlgorithmChoiceAvailable(state, id)
            ? ""
            : c.unavailableLabel +
              " · " +
              (id === "final-spike" ? c.metricReach + " ≥ 60" : c.capacityTitle + " < 25"),
        })),
      };
    },
    apply(i) {
      const turn = currentAlgorithmDecision(state),
        id = turn.choiceIds[i];
      const before = state.stories.length;
      state = applyAlgorithmChoice(state, id);
      const event = state.log.at(-1)?.eventId;
      const reaction = [c.choices[id].detail];
      if (state.stories.length > before) {
        const published = story(state.stories.at(-1));
        reaction.push(published.title, published.body);
      } else if (event) reaction.push(c.events[event].title, c.events[event].body);
      for (const [key, limit] of Object.entries({ truth: 45, reach: 35, trust: 45, capacity: 30 })) {
        if (state.metrics[key] < limit) reaction.push(c.lowMetricWarnings[key]);
      }
      return { reaction, tag: event ? c.events[event].title : undefined };
    },
    ending() {
      const id = state.endingId,
        end = c.endings[id];
      return { id, title: end.title, text: [c.resultEyebrow, end.body] };
    },
  };
};
