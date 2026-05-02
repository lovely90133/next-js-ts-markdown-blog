type PostType = {
  slug: string
  title: string
  date: string
  coverImage: string
  excerpt: string
  content: string
  tags?: string[]
}

export type SearchIndexItem = {
  slug: string
  title: string
  excerpt: string
  date: string
  tags: string[]
  coverImage: string
  plainText: string
}

export default PostType
