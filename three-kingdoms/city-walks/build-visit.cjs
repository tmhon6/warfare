// node build-visit.cjs > Weathered-Cities.html
// The review build must work offline, including when opened from a phone's
// Downloads folder. Inline the same local modules used by dist/visit.html.
'use strict';
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const read=path=>readFileSync(join(__dirname,'dist',path),'utf8');
const license=`/*
The MIT License

Copyright © 2010-2023 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/
`;
const roles=readFileSync(join(__dirname,'dist/art/city-opera.webp')).toString('base64');
const travelers=readFileSync(join(__dirname,'dist/art/city-travelers.webp')).toString('base64');
const html=read('visit.html').replace('src="art/city-opera.webp"','src="data:image/webp;base64,'+roles+'"')
.replace('src="art/city-travelers.webp"','src="data:image/webp;base64,'+travelers+'"')
.replace(/<script src="((?:engine|lib|art|scenarios)\/[a-z0-9.\-]+\.js)"><\/script>/g,(_,name)=>{
  const source=read(name).replace(/<\/script/gi,'<\\/script');
  return '<script>\n'+(name==='lib/three.min.js'?license:'')+'// module: '+name+'\n'+source+'\n</script>';
});
if(/<(?:script|img)\b[^>]*\bsrc="(?!data:)|<link\s+href=/.test(html))throw Error('External dependency in preview');
process.stdout.write(html);
