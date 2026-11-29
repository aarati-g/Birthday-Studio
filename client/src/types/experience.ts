export interface PhotoMemoryItem {
  id: string;
  assetId?: string;
  url: string;
  caption: string;
  dateLabel?: string;
}

export interface TimelineMomentItem {
  id: string;
  title: string;
  dateLabel: string;
  caption: string;
  photoUrl?: string;
}

export interface InsideJokeItem {
  id: string;
  punchline: string;
  backstory: string;
  nickname?: string;
}

export interface TriviaQuestionItem {
  id: string;
  question: string;
  answer: string;
  hint: string;
}
