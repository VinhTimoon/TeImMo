"""Emit TeImMo JSON evidence from Python unittest; run with -B to avoid bytecode changes."""
import argparse
import json
import sys
import unittest
from pathlib import Path

class EvidenceResult(unittest.TextTestResult):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.records = {}

    def record(self, test, status):
        if self.records.get(test.id()) != 'failed':
            self.records[test.id()] = status

    def addSuccess(self, test):
        super().addSuccess(test)
        self.record(test, 'passed')

    def addFailure(self, test, err):
        super().addFailure(test, err)
        self.record(test, 'failed')

    def addError(self, test, err):
        super().addError(test, err)
        self.record(test, 'failed')

    def addSkip(self, test, reason):
        super().addSkip(test, reason)
        self.record(test, 'skipped')

    def addExpectedFailure(self, test, err):
        super().addExpectedFailure(test, err)
        self.record(test, 'skipped')

    def addUnexpectedSuccess(self, test):
        super().addUnexpectedSuccess(test)
        self.record(test, 'failed')

    def addSubTest(self, test, subtest, err):
        super().addSubTest(test, subtest, err)
        if err is not None:
            self.record(test, 'failed')

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('start_dir')
    parser.add_argument('--pattern', default='test*.py')
    args = parser.parse_args()
    sys.path.insert(0, str(Path.cwd()))
    suite = unittest.defaultTestLoader.discover(args.start_dir, pattern=args.pattern)
    result = unittest.TextTestRunner(resultclass=EvidenceResult, verbosity=2).run(suite)
    tests = [{'id': key, 'status': value} for key, value in result.records.items()]
    print(json.dumps({'teimmoEvidence': 1, 'tests': tests}))
    return 0 if result.wasSuccessful() and tests else 1

if __name__ == '__main__':
    sys.exit(main())
