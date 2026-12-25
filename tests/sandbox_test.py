import runpy,json,unittest
s=runpy.run_path("public/sandbox.py")
class Test(unittest.TestCase):
 def test_memory(self):
  f=s["prepare_source"]('def decide(obs, memory):\n    memory["n"] = memory.get("n", 0)+1\n    return "WAIT"')
  m={}
  for i in range(3):
   r=json.loads(s["run_decision"](f,"{}",json.dumps(m)));m=r["memory"]
  self.assertEqual(m,{"n":3})
 def test_reject(self):
  for code in ['import os','def decide(obs,memory):\n return obs.__class__','def nope():\n pass','def decide(obs,memory):\n return "BOGUS"']:
   with self.assertRaises(Exception):
    f=s["prepare_source"](code);s["run_decision"](f,"{}","{}")
 def test_syntax(self):
  with self.assertRaises(SyntaxError):s["prepare_source"]('def decide(')
 def test_memory_limit(self):
  f=s["prepare_source"]('def decide(obs,memory):\n memory["s"]="a"*70000\n return "WAIT"')
  with self.assertRaises(ValueError):s["run_decision"](f,"{}","{}")
if __name__=="__main__":unittest.main()
