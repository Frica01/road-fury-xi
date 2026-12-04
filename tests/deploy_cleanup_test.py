"""Mocked destructive-path checks. No real Docker or production data."""
import importlib.util
import pathlib
import subprocess
import unittest
from unittest.mock import patch, Mock
spec=importlib.util.spec_from_file_location('deploy',pathlib.Path(__file__).resolve().parents[1]/'tools/deploy.py')
d=importlib.util.module_from_spec(spec)
spec.loader.exec_module(d)

class Safety(unittest.TestCase):
    def test_ownership(self):
        for name in ('road-fury:13.6-rc1','road-fury:git-123456789abc-20261204T000000Z-12345678','road-fury:rollback-20261204T000000Z-12345678','road-fury:candidate-20261204T000000Z-12345678'):
            self.assertTrue(d.owned_old_tag(name),name)
        for name in ('road-fury:latest','road-fury-local:13.6-rc1','caddy:latest','road-fury:manual','other/road-fury:13.6-rc1','road-fury:<none>'):
            self.assertFalse(d.owned_old_tag(name),name)

    def test_cleanup(self):
        protected='road-fury:git-123456789abc-20261204T000000Z-12345678'
        remove='road-fury:retained-20261204T000000Z-12345678'
        with patch.object(d,'verify_live'),patch.object(d,'other_containers',return_value=[{'Image':'protected'}]),patch.object(d,'read',return_value='\n'.join([protected,remove,'road-fury:latest','caddy:latest','road-fury:manual'])),patch.object(d,'image_id',side_effect=lambda tag:'protected' if tag==protected else 'old'),patch.object(d,'run') as run:
            d.cleanup({})
            run.assert_called_once_with('docker','image','rm',remove)

    def test_cleanup_fails_closed(self):
        with patch.object(d,'verify_live',side_effect=RuntimeError('mismatch')),patch.object(d,'run') as run:
            d.cleanup({})
            run.assert_not_called()

    def test_fixed_tag_shared(self):
        with patch.object(d,'other_containers',return_value=[{'Config':{'Image':d.ACTIVE}}]),patch.object(d,'run') as run:
            with self.assertRaises(RuntimeError): d.tag_active('new')
            run.assert_not_called()

    def test_switch_failure_pins_and_restores_without_cleanup(self):
        old={'image':d.ACTIVE,'image_id':'old','config':{},'commit':'a'}
        candidate={'image':'candidate','image_id':'new','config':{},'commit':'b'}
        state={'current':old,'previous':None,'pending':None,'project':'test'}
        with patch.object(d,'runtime_config',side_effect=lambda c,i:{}),patch.object(d,'stamp',return_value='20261204T000000Z-12345678'),patch.object(d,'run') as run,patch.object(d,'write_state') as write,patch.object(d,'tag_active') as tag,patch.object(d,'start',side_effect=[None,None]) as start,patch.object(d,'public_health',side_effect=RuntimeError('TLS')),patch.object(d,'image_id',return_value='old'),patch.object(d,'cleanup') as cleanup:
            with self.assertRaisesRegex(RuntimeError,'previous service restored'): d.switch(state,candidate,'backup')
            run.assert_called_once_with('docker','image','tag','old','road-fury:rollback-20261204T000000Z-12345678')
            self.assertEqual([call.args[0] for call in tag.call_args_list],['new','old'])
            self.assertEqual([call.args[0]['image_id'] for call in start.call_args_list],['new','old'])
            self.assertEqual(state['current']['image_id'],'old')
            self.assertIsNone(state['pending'])
            self.assertEqual(write.call_count,2)
            cleanup.assert_not_called()

    def test_rebuild_legacy_missing_fails_safe(self):
        with patch.object(d,'image_id',side_effect=subprocess.CalledProcessError(1,['docker'])),patch.object(d,'run') as run:
            with self.assertRaisesRegex(RuntimeError,'checkout previous approved SHA'): d.rebuild_previous({'image_id':'gone'},'test')
            run.assert_not_called()

if __name__=='__main__': unittest.main()
