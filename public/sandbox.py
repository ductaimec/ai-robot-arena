# Educational Python subset; not a hardened security sandbox.
import ast, json
_ALLOWED_ATTR = {"get","setdefault","append","pop","keys","values","items","count","index","sort","reverse","copy","clear","update","add","discard","remove","join","split","startswith","endswith"}
_SAFE = {k:__builtins__[k] if isinstance(__builtins__,dict) else getattr(__builtins__,k) for k in ["abs","min","max","sum","len","range","enumerate","zip","sorted","list","dict","set","tuple","str","int","float","bool","any","all","round","reversed"]}
def prepare_source(src):
    if len(src)>20000: raise ValueError("Code too long")
    tree=ast.parse(src)
    for node in ast.walk(tree):
        if isinstance(node,(ast.Import,ast.ImportFrom,ast.ClassDef,ast.Global,ast.Nonlocal,ast.With,ast.AsyncWith,ast.AsyncFunctionDef,ast.Await,ast.Yield,ast.YieldFrom,ast.Try,ast.Raise,ast.Lambda,ast.Delete)):
            raise ValueError("Unsupported Python construct: "+type(node).__name__)
        if isinstance(node,ast.Attribute) and node.attr not in _ALLOWED_ATTR:
            raise ValueError("Unsupported attribute: "+node.attr)
        if isinstance(node,ast.Name) and node.id.startswith("_"):
            raise ValueError("Private identifier not allowed")
        if isinstance(node,ast.FunctionDef) and (node.name.startswith("_") or node.decorator_list):
            raise ValueError("Private/decorated function not allowed")
    env={"__builtins__":_SAFE.copy()}
    # Only definitions at top level. No execution of submitted code outside decide.
    if any(not isinstance(n,ast.FunctionDef) for n in tree.body):
        raise ValueError("Only function definitions at module level")
    exec(compile(tree,"controller.py","exec"),env)
    if not callable(env.get("decide")):raise ValueError("Missing decide(obs, memory)")
    return env["decide"]
def run_decision(fn, observation_json, memory_json):
    obs=json.loads(observation_json);mem=json.loads(memory_json)
    a=fn(obs,mem)
    if a not in ("FORWARD","BACKWARD","TURN_LEFT","TURN_RIGHT","WAIT"):raise ValueError("Invalid action")
    m=json.dumps(mem,allow_nan=False)
    if len(m)>65536:raise ValueError("Memory limit 64 KiB")
    return json.dumps({"action":a,"memory":mem},allow_nan=False)
