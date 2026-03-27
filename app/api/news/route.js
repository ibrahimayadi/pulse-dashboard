import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const idsRes = await fetch(
      'https://hacker-news.firebaseio.com/v0/topstories.json',
      { next: { revalidate: 600 } }
    );
    const ids = await idsRes.json();
    const top8 = ids.slice(0, 8);
    
    const stories = await Promise.all(
      top8.map(async (id) => {
        const res = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
        return res.json();
      })
    );
    
    return NextResponse.json(stories.filter(Boolean));
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch news' }, { status: 500 });
  }
}
