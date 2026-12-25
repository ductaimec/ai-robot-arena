# ROBOT 1 — BFS khám phá ưu tiên hướng đích
# Mẫu cho cảm biến đặt tại tâm: đủ 4 hướng chính, tầm >= 1.5.
# Sector có thể thay tia trước nếu số tia lẻ và có tia giữa 0°.
# Không dùng bản đồ thật. Chỉ nhớ các ô đã thấy từ lần chạy.
def cell_key(p):
    return str(p[0]) + "," + str(p[1])

def turn_or_move(obs, direction):
    delta = (direction - obs["heading"]) % 360
    if delta == 0:
        return "FORWARD"
    if delta == 180:
        return "BACKWARD"
    if delta == 90:
        return "TURN_LEFT"
    return "TURN_RIGHT"

def decide(obs, memory):
    p = [int(obs["position"][0]), int(obs["position"][1])]
    goal = [int(obs["goal"][0]), int(obs["goal"][1])]
    key = cell_key(p)
    graph = memory.setdefault("graph", {})
    safe = []
    # Chỉ tia đúng hướng trục và xuất phát từ tâm được dùng.
    for s in obs["sensors"].values():
        if abs(s["origin"][0] - obs["position"][0]) > 0.000001 or abs(s["origin"][1] - obs["position"][1]) > 0.000001:
            continue
        for r in s["readings"]:
            a = int(round(r["angle"])) % 360
            if a % 90 != 0 or abs(r["angle"] - a) > 0.000001:
                continue
            dx, dy = [(1, 0), (0, 1), (-1, 0), (0, -1)][a // 90]
            q = [p[0] + dx, p[1] + dy]
            if r["distance"] > 1.32 and q not in safe:
                safe.append(q)
    # Danh sách cạnh đã quan sát; robot khác là cản động, không phải tường.
    known = graph.setdefault(key, [])
    for q in safe:
        if q not in known:
            known.append(q)
    if not safe:
        return "WAIT"

    # Ưu tiên hướng gần đích, không có đường đi dựng sẵn.
    ordered = []
    pending = safe.copy()
    while pending:
        best = pending[0]
        for q in pending:
            if abs(q[0]-goal[0])+abs(q[1]-goal[1]) < abs(best[0]-goal[0])+abs(best[1]-goal[1]):
                best = q
        ordered.append(best)
        pending.remove(best)

    # BFS tìm ô chưa thăm, ưu tiên hướng gần đích khi cùng mức.
    chosen = None
    queue = [[q, q] for q in ordered]
    seen = [key]
    while queue:
        node, first = queue.pop(0)
        k = cell_key(node)
        if k in seen:
            continue
        seen.append(k)
        if node == goal or k not in graph:
            chosen = first
            break
        for neighbor in graph[k]:
            if cell_key(neighbor) not in seen:
                queue.append([neighbor, first])
    if chosen is None:
        # Mạng đã khám phá hết hoặc đường qua robot khác đang bị chặn.
        return "WAIT"
    diff = [chosen[0]-p[0], chosen[1]-p[1]]
    direction = [(1,0),(0,1),(-1,0),(0,-1)].index(tuple(diff))*90
    return turn_or_move(obs, direction)
