"""Fixed-origin GitHub JSON client for the isolated synthetic runner demo.
Never send provider credentials. No redirects, retries, or arbitrary endpoints.
"""
from __future__ import annotations
import json
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import URLError, HTTPError

class GitHubDemoError(RuntimeError):
    pass

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise GitHubDemoError('unexpected redirect')

class GitHubJSON:
    def __init__(self, token: str):
        if not isinstance(token, str) or not token or len(token)>4096 or any(c.isspace() for c in token):
            raise GitHubDemoError('token unavailable')
        self._token=token
        self._opener=build_opener(NoRedirect())
    def post(self, path: str, data: dict) -> dict:
        if path not in ('/graphql','/repos/pikipiki/heroes3-goonks-and-magic/git/refs'):
            raise GitHubDemoError('unexpected GitHub endpoint')
        request=Request('https://api.github.com'+path, data=json.dumps(data,allow_nan=False).encode(),method='POST',headers={'Authorization':'Bearer '+self._token,'Accept':'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'synthetic-budget-qualification'})
        try:
            with self._opener.open(request,timeout=20) as response:
                raw=response.read(2_000_001)
            if len(raw)>2_000_000: raise GitHubDemoError('response exceeds bound')
            obj=json.loads(raw)
            if type(obj) is not dict: raise GitHubDemoError('invalid GitHub response')
            return obj
        except (URLError,HTTPError,TimeoutError,ValueError,OSError) as exc:
            raise GitHubDemoError('GitHub request failed; outcome uncertain; no retry') from None
    def execute(self, query: str, variables: dict) -> dict:
        return self.post('/graphql',{'query':query,'variables':variables})
