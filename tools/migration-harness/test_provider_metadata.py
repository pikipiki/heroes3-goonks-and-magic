import json
import unittest
from unittest.mock import patch, MagicMock

from provider_metadata import MAX_BYTES, ProbeError, fetch_metadata, parse_metadata

def sample():
    return {'object':'list','data':[{'id':'deepseek-flash','object':'model','owned_by':'deepseek',
        'context_window':1048576,'max_output_tokens':393216,'input_modalities':['text','image'],
        'output_modalities':['text'],'effort':{'supported_levels':['low','high','max']}}]}

class MetadataTests(unittest.TestCase):
    def test_baseline(self):
        self.assertEqual(parse_metadata(json.dumps(sample()).encode())['context_window'],1048576)

    def test_fail_closed(self):
        for raw in [b'',b'{}',b'{"object":"list","object":"list"}',b' '*(MAX_BYTES+1)]:
            with self.subTest(raw_len=len(raw)), self.assertRaises(ProbeError):
                parse_metadata(raw)
        for key,value in [('context_window',1048577),('max_output_tokens',393217),('context_window',True),
                          ('effort',{'supported_levels':['high']}),('owned_by','other')]:
            data=sample()
            data['data'][0][key]=value
            with self.subTest(key=key),self.assertRaises(ProbeError):
                parse_metadata(json.dumps(data).encode())

    def test_duplicate_model(self):
        data=sample(); data['data']*=2
        with self.assertRaises(ProbeError):
            parse_metadata(json.dumps(data).encode())

    @patch('provider_metadata.http.client.HTTPSConnection')
    def test_only_get_fixed_host(self, constructor):
        client=constructor.return_value
        response=client.getresponse.return_value
        response.status=200
        response.getheader.side_effect=lambda name, default: 'application/json' if name=='Content-Type' else default
        response.read.return_value=json.dumps(sample()).encode()
        self.assertEqual(fetch_metadata('synthetic-key')['model'],'deepseek-flash')
        self.assertEqual(constructor.call_args.args,('api.deepseek.com',443))
        self.assertEqual(client.request.call_args.args,('GET','/models'))
        self.assertEqual(client.request.call_count,1)
        client.close.assert_called_once()

    @patch('provider_metadata.http.client.HTTPSConnection')
    def test_redirect_refused_and_no_retry(self, constructor):
        client=constructor.return_value; client.getresponse.return_value.status=302
        with self.assertRaises(ProbeError):
            fetch_metadata('synthetic-key')
        self.assertEqual(client.request.call_count,1)
        client.close.assert_called_once()

    @patch('provider_metadata.http.client.HTTPSConnection')
    def test_no_request_for_bad_credential(self, constructor):
        with self.assertRaises(ProbeError):
            fetch_metadata('bad\ncredential')
        constructor.assert_not_called()
