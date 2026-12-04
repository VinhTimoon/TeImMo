import {test} from 'node:test';import assert from 'node:assert/strict';import {parseResponse,ResponseProtocolError} from '../runtime.mjs';
test('empty successful provider answer with denied tools is permission failure, not retryable malformed model JSON',()=>{
 const response={event:'result',result:{status:'SUCCESS',response:'',denied_actions:[{action:'command',display_name:'Bash'}]}};
 assert.throws(()=>parseResponse(JSON.stringify(response)),e=>!(e instanceof ResponseProtocolError)&&/tool permission denial/.test(e.message));
 response.result.response=JSON.stringify({summary:'Read file fallback completed',files:[]});assert.equal(parseResponse(JSON.stringify(response)).summary,'Read file fallback completed');
});
