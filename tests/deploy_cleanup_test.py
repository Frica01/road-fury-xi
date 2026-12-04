"""Mocked destructive-path checks. No real Docker or production data."""
import importlib.util
import pathlib
import os
import stat
import tempfile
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
        for hosted in (False,True):
            with self.subTest(hosted=hosted), patch.dict(os.environ,{'GITHUB_ACTIONS':'true' if hosted else 'false','RUNNER_ENVIRONMENT':'github-hosted' if hosted else ''}):
                old={'image':d.ACTIVE,'image_id':'old','config':{},'commit':'a'}
                candidate={'image':'candidate','image_id':'new','config':{},'commit':'b'}
                state={'current':old,'previous':None,'pending':None,'project':'test'}
                with patch.object(d,'runtime_config',side_effect=lambda c,i:{}),patch.object(d,'stamp',return_value='20261204T000000Z-12345678'),patch.object(d,'run') as run,patch.object(d,'write_state') as write,patch.object(d,'tag_active') as tag,patch.object(d,'start',side_effect=[None,None]) as start,patch.object(d,'public_health',side_effect=RuntimeError('TLS')),patch.object(d,'image_id',return_value='old'),patch.object(d,'cleanup') as cleanup:
                    with self.assertRaisesRegex(RuntimeError,'previous service restored'): d.switch(state,candidate,'backup')
                    expected=[('docker','image','tag','old','road-fury:rollback-20261204T000000Z-12345678')]
                    if hosted:
                        expected.extend([('docker','inspect','--format','{{json .State.Health}}','road-fury-server'),
                                         ('docker','logs','--tail','80','road-fury-server')])
                    self.assertEqual([c.args for c in run.call_args_list],expected)
                    self.assertEqual([call.args[0] for call in tag.call_args_list],['new','old'])
                    self.assertEqual([call.args[0]['image_id'] for call in start.call_args_list],['new','old'])
                    self.assertEqual(state['current']['image_id'],'old')
                    self.assertIsNone(state['pending'])
                    self.assertEqual(write.call_count,2)
                    cleanup.assert_not_called()

    def test_historical_checkout_readable_and_journal_stays_private(self):
        # Actual Git worktree, not mocked mode bits. No Docker or real data.
        with tempfile.TemporaryDirectory() as temp:
            root=pathlib.Path(temp)/'repo'
            root.mkdir()
            subprocess.run(['git','init','-q'],cwd=root,check=True)
            (root/'server').mkdir()
            (root/'server'/'app.py').write_text('print(1)\n')
            subprocess.run(['git','add','.'],cwd=root,check=True)
            subprocess.run(['git','-c','user.name=CI','-c','user.email=ci@example.invalid','commit','-qm','fixture'],cwd=root,check=True)
            state=pathlib.Path(temp)/'state'
            state.mkdir(mode=0o700)
            source=state/'source'
            mask=os.umask(0o077)
            try:
                with patch.object(d,'ROOT',root):
                    d.checkout_historical(source,'HEAD')
                self.assertEqual(stat.S_IMODE((source/'server').stat().st_mode),0o755)
                self.assertEqual(stat.S_IMODE((source/'server'/'app.py').stat().st_mode),0o644)
                self.assertEqual(stat.S_IMODE(state.stat().st_mode),0o700)
                private=state/'private'
                private.write_text('synthetic')
                self.assertEqual(stat.S_IMODE(private.stat().st_mode),0o600)
            finally:
                os.umask(mask)

    def test_public_download_failure_restores_without_cleanup(self):
        old={'image':d.ACTIVE,'image_id':'old','config':{},'commit':'a'}
        candidate={'image':'candidate','image_id':'new','config':{},'commit':'b'}
        state={'current':old,'previous':None,'pending':None,'project':'test'}
        with patch.dict(os.environ,{'RF_PUBLIC_HEALTH_URL':d.PUBLIC_HEALTH,'GITHUB_ACTIONS':'false'}),patch.object(d,'runtime_config',return_value={}),patch.object(d,'run'),patch.object(d,'write_state'),patch.object(d,'tag_active'),patch.object(d,'start'),patch.object(d,'public_health'),patch.object(d,'image_id',return_value='old'),patch.object(d,'check_apk_delivery',side_effect=RuntimeError('APK mismatch')) as gate,patch.object(d,'cleanup') as cleanup:
            with self.assertRaisesRegex(RuntimeError,'previous service restored'):
                d.switch(state,candidate,'backup')
            gate.assert_called_once()
            self.assertTrue(gate.call_args.kwargs['public'])
            self.assertEqual(state['current']['image_id'],'old')
            self.assertIsNone(state['pending'])
            cleanup.assert_not_called()

    def test_rebuild_legacy_missing_fails_safe(self):
        with patch.object(d,'image_id',side_effect=subprocess.CalledProcessError(1,['docker'])),patch.object(d,'run') as run:
            with self.assertRaisesRegex(RuntimeError,'checkout previous approved SHA'): d.rebuild_previous({'image_id':'gone'},'test')
            run.assert_not_called()

if __name__=='__main__': unittest.main()
