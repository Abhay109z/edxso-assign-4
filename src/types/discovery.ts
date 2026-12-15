export type DataSourceMode = 'test_dataset' | 'supplied_data';

export type PipelineStage = 1 | 2 | 3 | 4 | 5 | 6;

export type PostSourceType = 'labelled_test_dataset' | 'user_supplied';

export interface LinkedInPost {
  id: string;
  url: string;
  authorName: string;
  authorHeadline: string;
  publishedDate: string;
  snippet: string;
  phraseMatch: string;
  sourceType: PostSourceType;
  commentCount: number;
}

export interface RawCommentEvent {
  id: string;
  postId: string;
  postUrl: string;
  commenterName: string;
  profileUrl: string;
  currentRole: string;
  organisation: string;
  location: string;
  headline: string;
  commentText: string;
  commentedAt: string;
}

export interface CommentEngagement {
  postId: string;
  postUrl: string;
  postAuthor: string;
  commentText: string;
  commentedAt: string;
}

export interface DeduplicatedCommenter {
  id: string;
  name: string;
  profileUrl: string;
  currentRole: string;
  organisation: string;
  location: string;
  headline: string;
  engagements: CommentEngagement[];
  postIds: string[];
  commentCount: number;
}

export interface RankingWeights {
  embedding: number;
  llmContext: number;
  engagement: number;
}

export type RelevanceTier = 'High' | 'Moderate' | 'Low';

export interface RankedCommenter extends DeduplicatedCommenter {
  rank: number;
  relevanceScore: number;
  relevanceTier: RelevanceTier;
  embeddingScore: number;
  llmContextScore: number;
  engagementScore: number;
  matchedTargetPersona: string;
  ecosystemIndicators: string[];
  multiSchoolReach: 'High' | 'Medium' | 'Low' | 'Unclear';
  explanation: string;
  outreachAngle: string;
}

export interface PipelineModelInfo {
  embeddingModel: string;
  classificationModel: string;
  discoveryMethod: string;
}

export interface PipelineRun {
  runId: string;
  phrase: string;
  sourceMode: DataSourceMode;
  sourceDisclosure: string;
  createdAt: string;
  modelInfo: PipelineModelInfo;
  posts: LinkedInPost[];
  rawCommentCount: number;
  deduplicatedCommenters: DeduplicatedCommenter[];
  rankedCommenters: RankedCommenter[];
  weights: RankingWeights;
}

export interface DiscoverResponse {
  phrase: string;
  sourceMode: DataSourceMode;
  sourceDisclosure: string;
  discoveryMethod: string;
  posts: LinkedInPost[];
  rawComments: RawCommentEvent[];
}

export interface AnalyzeResponse {
  rankedCommenters: RankedCommenter[];
  modelInfo: PipelineModelInfo;
  weights: RankingWeights;
  analyzedAt: string;
}
