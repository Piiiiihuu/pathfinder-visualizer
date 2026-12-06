from collections import deque
import heapq

ROWS = 20
COLS = 25


def in_bounds(r, c, rows, cols):
    return 0 <= r < rows and 0 <= c < cols


def find_neighbors(r, c, grid):
    rows = len(grid)
    cols = len(grid[0])
    for direction_row, direction_column in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        new_row, new_column = r + direction_row, c + direction_column
        if in_bounds(new_row, new_column, rows, cols) and grid[new_row][new_column] != 1:
            yield new_row, new_column


def reconstruct_path(parent, start_t, goal_t):
    if goal_t not in parent and start_t != goal_t:
        return []
    path = []
    current = goal_t
    while current is not None:
        path.append([current[0], current[1]])
        if current == start_t:
            break
        current = parent.get(current)
    path.reverse()
    return path


def heuristic(start_pos, goal_pos):
    return abs(start_pos[0] - goal_pos[0]) + abs(start_pos[1] - goal_pos[1])


def bfs(grid, start_t, goal_t):
    visited = []
    parent = {start_t: None}
    queue = deque([start_t])
    seen = {start_t}

    while queue:
        current = queue.popleft()
        visited.append([current[0], current[1]])
        if current == goal_t:
            break
        for nxt in find_neighbors(current[0], current[1], grid):
            if nxt not in seen:
                seen.add(nxt)
                parent[nxt] = current
                queue.append(nxt)

    path = reconstruct_path(parent, start_t, goal_t)
    return {"visited": visited, "path": path}


def dfs(grid, start_t, goal_t):
    visited = []
    parent = {start_t: None}
    stack = [start_t]
    seen = set()

    while stack:
        current = stack.pop()
        if current in seen:
            continue
        seen.add(current)
        visited.append([current[0], current[1]])
        if current == goal_t:
            break
        neighbors = list(find_neighbors(current[0], current[1], grid))
        for nxt in reversed(neighbors):
            if nxt not in seen:
                parent[nxt] = current
                stack.append(nxt)

    path = reconstruct_path(parent, start_t, goal_t)
    return {"visited": visited, "path": path}


def a_star(grid, start_pos, goal_pos):
    heap = [(heuristic(start_pos, goal_pos), start_pos)]
    g = {start_pos: 0}
    came_from = {start_pos: None}
    order = []

    while len(heap) != 0:
        _, current = heapq.heappop(heap)
        order.append([current[0], current[1]])
        if current == goal_pos:
            break
        for step in find_neighbors(current[0], current[1], grid):
            new_g = g[current] + 1
            if step not in g or g[step] > new_g:
                g[step] = new_g
                came_from[step] = current
                new_f = new_g + heuristic(step, goal_pos)
                heapq.heappush(heap, (new_f, step))

    astar_result = reconstruct_path(came_from, start_pos, goal_pos)
    return {"visited": order, "path": astar_result}


def solve_path(algorithm, grid, start, goal):
    rows = len(grid)
    cols = len(grid[0]) if rows > 0 else 0
    if rows == 0 or cols == 0:
        raise ValueError("Grid cannot be empty.")

    start_row, start_column = int(start[0]), int(start[1])
    goal_row, goal_column = int(goal[0]), int(goal[1])

    if not (in_bounds(start_row, start_column, rows, cols) and in_bounds(goal_row, goal_column, rows, cols)):
        raise ValueError("Start or goal is outside grid bounds.")

    start_t = (start_row, start_column)
    goal_t = (goal_row, goal_column)
    algo = (algorithm or "bfs").lower()

    if algo == "bfs":
        return bfs(grid, start_t, goal_t)
    if algo == "dfs":
        return dfs(grid, start_t, goal_t)
    if algo == "astar":
        return a_star(grid, start_t, goal_t)

    raise ValueError(f"Unsupported algorithm: {algorithm}")