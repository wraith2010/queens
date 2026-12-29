// How far down must one look for a smaller solution inside an n-queens solution?
//
//   g++ -O3 -march=native -pthread gaps.cpp -o gaps
//   ./gaps solutions 12 4     every solution
//   ./gaps clash 12 4         every array with exactly one clashing pair
//   ./gaps random 12 4        a million random arrays
//   ./gaps lineage 12 4       solutions traced back to n = 4 in steps of up to 1..4 sizes
//   ./gaps family 60 6        the orphans of Theorem 3
//
// Removing d queens with their rows and columns leaves an array of size n - d. The gap of
// an array is the smallest d >= 1 for which some choice of d queens leaves a solution, so
// a parent is a gap of 1. What is left after only some of the d are gone need not be a
// solution. The last argument is the largest d tried.
#include <algorithm>
#include <atomic>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <mutex>
#include <random>
#include <string>
#include <thread>
#include <unordered_set>
#include <vector>

using Count = unsigned long long;
using Mask = unsigned long long;
using Bits = unsigned __int128;

static int n, deepest;

// Removes the queens in the rows of `gone`. Returns whether a solution is left.
static bool leavesSolution(const int* board, int size, Mask gone, int* left = nullptr) {
    Mask columns = 0;
    for (Mask g = gone; g; g &= g - 1) columns |= 1ull << board[__builtin_ctzll(g)];
    Bits sums = 0, differences = 0;
    int row = 0;
    for (int i = 0; i < size; i++) {
        if (gone >> i & 1) continue;
        int column = board[i] - __builtin_popcountll(columns & ((1ull << board[i]) - 1));
        Bits sum = Bits(1) << (column + row), difference = Bits(1) << (column - row + size);
        if ((sums & sum) || (differences & difference)) return false;
        sums |= sum, differences |= difference;
        if (left) left[row] = column;
        row++;
    }
    return true;
}

// Calls visit(rows) for each way to choose d of the rows, until it returns true.
template <class Visit>
static bool choose(int size, int d, Visit visit) {
    for (Mask rows = (1ull << d) - 1; rows < 1ull << size;) {
        if (visit(rows)) return true;
        Mask low = rows & -rows, next = rows + low;
        rows = (((next ^ rows) >> 2) / low) | next;
    }
    return false;
}

static int gap(const int* board, int size) {
    for (int d = 1; d <= deepest && d < size; d++)
        if (choose(size, d, [&](Mask rows) { return leavesSolution(board, size, rows); })) return d;
    return 0;
}

static int symmetries(const int* board) {
    bool quarter = true, half = true;
    for (int i = 0; i < n; i++) {
        quarter = quarter && board[board[i]] == n - 1 - i;
        half = half && board[n - 1 - i] == n - 1 - board[i];
    }
    return quarter ? 4 : half ? 2 : 1;
}

struct Totals {
    Count all = 0, weighted = 0, byGap[16] = {}, weightedByGap[16] = {};
    int example[16][32] = {};
    void add(const int* board, bool weigh) {
        int g = gap(board, n), w = weigh ? symmetries(board) : 0;
        if (!byGap[g]) std::memcpy(example[g], board, n * sizeof(int));
        all++, weighted += w, byGap[g]++, weightedByGap[g] += w;
    }
    void add(const Totals& o) {
        all += o.all, weighted += o.weighted;
        for (int g = 0; g < 16; g++) {
            if (!byGap[g] && o.byGap[g]) std::memcpy(example[g], o.example[g], sizeof example[g]);
            byGap[g] += o.byGap[g], weightedByGap[g] += o.weightedByGap[g];
        }
    }
};

// Visits every array with exactly `clashes` (0 or 1) pairs on a shared diagonal.
template <class Visit>
static void place(int row, unsigned used, int* board, int clashes, Visit& visit) {
    if (row == n) {
        if (!clashes) visit(board);
        return;
    }
    for (int c = 0; c < n; c++) {
        if (used >> c & 1) continue;
        int left = clashes;
        for (int r = 0; r < row && left >= 0; r++) left -= std::abs(board[r] - c) == row - r;
        if (left < 0) continue;
        board[row] = c;
        place(row + 1, used | 1u << c, board, left, visit);
    }
}

template <class Work>
static void parallel(size_t jobs, Work work) {
    std::atomic<size_t> next{0};
    std::vector<std::thread> threads;
    for (unsigned t = 0; t < std::max(1u, std::thread::hardware_concurrency()); t++)
        threads.emplace_back([&] { for (size_t i; (i = next++) < jobs;) work(i); });
    for (auto& t : threads) t.join();
}

static void report(const char* what, const Totals& t, bool weighed) {
    std::printf("%s n=%d all=%llu", what, n, t.all);
    if (weighed) std::printf(" fundamental=%llu", t.weighted / 8);
    std::printf("\n");
    Count within = 0;
    for (int k = 1; k <= deepest + 1; k++) {
        int g = k > deepest ? 0 : k;
        if (!t.byGap[g]) continue;
        within += t.byGap[g];
        std::printf(g ? "  gap %d: " : "  gap over %d: ", g ? g : deepest);
        std::printf("%llu", t.byGap[g]);
        if (weighed) std::printf(" (fundamental %llu)", t.weightedByGap[g] / 8);
        if (g) std::printf(" within %.4f%%", 100.0 * within / t.all);
        std::printf("  e.g.");
        for (int i = 0; i < n; i++) std::printf(" %d", t.example[g][i]);
        std::printf("\n");
    }
    std::fflush(stdout);
}

static void count(bool clash) {
    Totals t;
    std::mutex lock;
    parallel(size_t(n) * n, [&](size_t job) {
        int board[32] = {int(job / n), int(job % n)};
        if (board[0] == board[1] || 2 * board[0] >= n) return;  // mirrors are added below
        int left = clash - (std::abs(board[0] - board[1]) == 1);
        if (left < 0) return;
        Totals part;
        auto visit = [&](const int* b) { part.add(b, !clash); };
        int times = 2 * board[0] == n - 1 ? 1 : 2;
        place(2, 1u << board[0] | 1u << board[1], board, left, visit);
        std::lock_guard<std::mutex> hold(lock);
        while (times--) t.add(part);
    });
    report(clash ? "clash" : "solutions", t, !clash);
}

static void sample() {
    Totals t;
    std::mutex lock;
    parallel(100, [&](size_t job) {
        std::mt19937_64 random(job + 1);
        Totals part;
        int board[32];
        for (int i = 0; i < n; i++) board[i] = i;
        for (int k = 0; k < 10000; k++) std::shuffle(board, board + n, random), part.add(board, false);
        std::lock_guard<std::mutex> hold(lock);
        t.add(part);
    });
    report("random", t, false);
}

static Mask encode(const int* board, int size) {
    Mask code = 0;
    for (int i = 0; i < size; i++) code = code << 4 | board[i];
    return code;
}

// traced[s][m] holds the solutions of size m that lead back to n = 4 in steps of up to s
// sizes, passing only through solutions. s = 0 stands for steps of any length, which is
// the same as containing a solution for n = 4.
static void lineage() {
    int largest = n;
    std::vector<std::vector<std::unordered_set<Mask>>> traced(deepest + 1, std::vector<std::unordered_set<Mask>>(largest + 1));
    for (n = 4; n <= largest; n++) {
        std::vector<std::vector<int>> boards;
        std::vector<int> board(n);
        auto visit = [&](const int* b) { boards.emplace_back(b, b + n); };
        place(0, 0, board.data(), 0, visit);
        std::vector<Count> reached(deepest + 1);
        std::mutex lock;
        parallel(boards.size(), [&](size_t job) {
            const int* b = boards[job].data();
            std::vector<char> hit(deepest + 1, n == 4);
            int left[32];
            if (n > 4) hit[0] = choose(n, n - 4, [&](Mask rows) { return leavesSolution(b, n, rows); });
            for (int d = 1; d <= deepest && n - d >= 4; d++)
                choose(n, d, [&](Mask rows) {
                    if (leavesSolution(b, n, rows, left))
                        for (int s = d; s <= deepest; s++)
                            if (!hit[s] && traced[s][n - d].count(encode(left, n - d))) hit[s] = 1;
                    return bool(hit[d]);
                });
            // A line in steps of up to s is also a line in steps of up to s + 1.
            for (int s = 2; s <= deepest; s++) hit[s] |= hit[s - 1];
            int w = symmetries(b);
            std::lock_guard<std::mutex> hold(lock);
            for (int s = 0; s <= deepest; s++)
                if (hit[s]) reached[s] += w, traced[s][n].insert(encode(b, n));
        });
        Count total = 0;
        for (auto& b : boards) total += symmetries(b.data());
        std::printf("lineage n=%d fundamental=%llu", n, total / 8);
        for (int s = 1; s <= deepest; s++) std::printf(" steps<=%d:%llu", s, reached[s] / 8);
        std::printf(" any:%llu\n", reached[0] / 8);
        std::fflush(stdout);
    }
}

static void family() {
    int largest = n;
    for (n = 7; n <= largest; n++) {
        if (n % 2 == 0 || n % 3 == 0) continue;
        int shift = n % 6 == 5 ? 2 : std::max(2, (n - 1) / 6), board[64], found = 0;
        for (int i = 0; i < n; i++) board[i] = (2 * i + 2 * shift) % n;
        for (int d = 1; d <= deepest && d < n && !found; d++)
            choose(n, d, [&](Mask rows) {
                if (!leavesSolution(board, n, rows)) return false;
                found = d;
                std::printf("family n=%d gap=%d remove positions", n, d);
                for (Mask r = rows; r; r &= r - 1) std::printf(" %d", __builtin_ctzll(r));
                std::printf("\n");
                return true;
            });
        if (!found) std::printf("family n=%d gap over %d\n", n, deepest);
        std::fflush(stdout);
    }
}

int main(int argc, char** argv) {
    std::string mode = argc > 1 ? argv[1] : "";
    n = argc > 2 ? std::atoi(argv[2]) : 8, deepest = argc > 3 ? std::atoi(argv[3]) : 4;
    int limit = mode == "family" ? 63 : mode == "lineage" ? 16 : 20;
    if (n < 4 || n > limit || deepest < 1 || deepest > 15) return std::fprintf(stderr, "n or depth out of range\n"), 1;
    if (mode == "solutions") count(false);
    else if (mode == "clash") count(true);
    else if (mode == "random") sample();
    else if (mode == "lineage") lineage();
    else if (mode == "family") family();
    else return std::fprintf(stderr, "mode: solutions, clash, random, lineage or family\n"), 1;
}
