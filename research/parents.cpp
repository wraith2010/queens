// Counts the n-queens solutions that have a parent: a queen whose removal, along
// with its row and column, leaves a solution one size smaller.
//
//   g++ -O3 -march=native -pthread parents.cpp -o parents && ./parents 12
//
// Fundamental counts treat mirrors and rotations as one solution. Each solution is
// weighted by its number of symmetries, and the total is divided by eight.
#include <atomic>
#include <cstdio>
#include <cstdlib>
#include <thread>
#include <utility>
#include <vector>

using Count = unsigned long long;

struct Totals {
    Count all = 0, withParent = 0, withCorner = 0, parentQueens = 0;
    Count weighted = 0, weightedWithParent = 0, weightedWithCorner = 0;

    void add(const Totals& o) {
        all += o.all, withParent += o.withParent, withCorner += o.withCorner;
        parentQueens += o.parentQueens, weighted += o.weighted;
        weightedWithParent += o.weightedWithParent, weightedWithCorner += o.weightedWithCorner;
    }
};

static int n;

static bool leavesSolution(const int* board, int removed) {
    Count sums = 0, differences = 0;
    for (int i = 0, row = 0; i < n; i++) {
        if (i == removed) continue;
        int column = board[i] - (board[i] > board[removed]);
        Count sum = 1ull << (column + row), difference = 1ull << (column - row + n);
        if ((sums & sum) || (differences & difference)) return false;
        sums |= sum, differences |= difference, row++;
    }
    return true;
}

// A solution is never its own mirror image, so only rotations count.
static int symmetries(const int* board) {
    bool quarter = true, half = true;
    for (int i = 0; i < n; i++) {
        quarter = quarter && board[board[i]] == n - 1 - i;
        half = half && board[n - 1 - i] == n - 1 - board[i];
    }
    return quarter ? 4 : half ? 2 : 1;
}

static void record(const int* board, Totals& t) {
    int weight = symmetries(board), parents = 0;
    for (int row = 0; row < n; row++) parents += leavesSolution(board, row);
    bool corner = board[0] == 0 || board[0] == n - 1 || board[n - 1] == 0 || board[n - 1] == n - 1;
    t.all++, t.weighted += weight, t.parentQueens += parents;
    if (parents) t.withParent++, t.weightedWithParent += weight;
    if (corner) t.withCorner++, t.weightedWithCorner += weight;
}

static void place(int row, unsigned columns, unsigned left, unsigned right, int* board, Totals& t) {
    if (row == n) return record(board, t);
    for (unsigned safe = ((1u << n) - 1) & ~(columns | left | right); safe; safe &= safe - 1) {
        board[row] = __builtin_ctz(safe);
        unsigned queen = safe & -safe;
        place(row + 1, columns | queen, (left | queen) << 1, (right | queen) >> 1, board, t);
    }
}

int main(int argc, char** argv) {
    n = argc > 1 ? std::atoi(argv[1]) : 8;
    if (n < 2 || n > 20) return std::fprintf(stderr, "n must be from 2 to 20\n"), 1;

    std::vector<std::pair<int, int>> starts;
    for (int a = 0; a < n; a++)
        for (int b = 0; b < n; b++)
            if (std::abs(a - b) > 1) starts.push_back({a, b});

    std::atomic<size_t> next{0};
    std::vector<Totals> parts(std::max(1u, std::thread::hardware_concurrency()));
    std::vector<std::thread> threads;
    for (Totals& part : parts)
        threads.emplace_back([&] {
            int board[32];
            for (size_t i; (i = next++) < starts.size();) {
                board[0] = starts[i].first, board[1] = starts[i].second;
                unsigned a = 1u << board[0], b = 1u << board[1];
                place(2, a | b, ((a << 1) | b) << 1, ((a >> 1) | b) >> 1, board, part);
            }
        });
    for (auto& thread : threads) thread.join();

    Totals t;
    for (const Totals& part : parts) t.add(part);
    std::printf("n=%d all=%llu withParent=%llu withCorner=%llu parentQueens=%llu "
                "fundamental=%llu withParent=%llu withCorner=%llu p=%.4f np=%.3f\n",
                n, t.all, t.withParent, t.withCorner, t.parentQueens, t.weighted / 8, t.weightedWithParent / 8,
                t.weightedWithCorner / 8, t.all ? double(t.withParent) / t.all : 0,
                t.all ? double(n) * t.withParent / t.all : 0);
}
