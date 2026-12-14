declare module "yt-search" {
  interface VideoSearchResult {
    videoId: string;
    title: string;
    url: string;
  }

  interface SearchResult {
    videos: VideoSearchResult[];
  }

  function yts(query: string): Promise<SearchResult>;
  export = yts;
}
