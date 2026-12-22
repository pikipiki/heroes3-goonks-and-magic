import hashlib,json,subprocess,sys
from pathlib import Path

location=Path(sys.argv[1])
repository=sys.argv[2]
revision='78cfe6e1be62ec5b8728a0957b81c3aa0ca6709e'
archive='outputs/wog-priorities-0.4.147/campaign-runtime/native-original-town-conversion-218.json'
raw=subprocess.check_output(['gh','api',f'repos/{repository}/contents/{archive}?ref={revision}','-H','Accept: application/vnd.github.raw+json'],timeout=30)
digest=hashlib.sha256(raw).hexdigest()
assert digest=='b4c77ba6dd2e0b37472e61975d3aa68681ccc9d4b772ccf53b9fef78c74680da'
native=json.loads(raw)
assert native['passed'] and native['originalCampaign']=='zc4'
assert native['engineSha256']=='00d0c7926cd8f45b41ad467f2173d6533cdc6439b895731d9f562633b40d85dc'
before,after=native['before'],native['demolished']
assert before['mode']==after['mode']=='town'
assert before['day']==after['day']==1
assert before['caveBuilder']['hero']==after['caveBuilder']['hero']==116
assert before['caveBuilder']['town']==after['caveBuilder']['town']==476
[building]=before['caveBuilder']['buildings']
assert building['building']==10 and building['name']=='Village Hall' and building['enabled']
assert building['gold']==500 and building['occupants']==0
assert not before['caveBuilder']['ruined'] and after['caveBuilder']['ruined']
assert after['caveBuilder']['buildings']==[]
assert before['caveBuilder']['remaining']==4 and after['caveBuilder']['remaining']==3
assert [old-new for old,new in zip(before['resources'],after['resources'],strict=True)]==[0,0,0,0,0,0,500,0]
result={'native_revision':revision,'witness_sha256':digest,'engine_sha256':native['engineSha256'],'original_campaign':'zc4','removed_building':building['name'],'paid_gold':500,'gold_before':before['resources'][6],'gold_after':after['resources'][6],'quota_before':4,'quota_after':3,'ruined_after':True,'reused_native_attestation_run':50932396765}
(location/'native-demolition-receipt.json').write_text(json.dumps(result,indent=2)+'\n')
(location/'native-input.json').write_bytes(raw)
print(json.dumps(result))
