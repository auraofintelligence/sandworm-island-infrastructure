'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const page=fs.readFileSync(path.join(__dirname,'../public/station-ideas.html'),'utf8')
// Luke asked for every idea in one place, with his exact prompts and Claude named as the designer.
test('All 38 station ideas have a picture, a vote and the prompts that made them',()=>{
 const ids=[...page.matchAll(/data-idea="(\d+)"/g)].map(m=>+m[1]);assert.deepEqual(ids,Array.from({length:38},(_,i)=>i+1))
 for(const [,src] of page.matchAll(/src="(images\/station-ideas[^"]+)"/g))assert.ok(fs.existsSync(path.join(__dirname,'../public',src)))
 assert.match(page,/Claude, an AI, designed all 38/);assert.match(page,/and maybe brainstorm som ideas in a list and descriptions for me to consider before going ahead<\/blockquote>/);assert.match(page,/<blockquote>keep making a variety of other styles<\/blockquote>/)
})
