// Even against odd board sizes. For every solution: is there a queen on the
// center square, does the board look the same after a half turn, and is there a parent?
//
//   g++ -O3 -march=native -pthread center.cpp -o center
//   ./center 13         every solution for n = 13
//   ./center 21 half    only the half-turn solutions, which reach larger n
#include <algorithm>
#include <atomic>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <thread>
#include <vector>

using Count = unsigned long long;

static int n;

enum Group { ALL, CENTER, NO_CENTER, NO_CORNER, HALF_TURN, GROUPS };
static const char* const NAMES[GROUPS] = {"all", "center queen", "no center queen", "no corner queen", "half-turn"};

struct Tally {
    Count total[GROUPS] = {}, parent[GROUPS] = {};
    // Half-turn solutions whose center queen can be removed, and those with another removable queen.
    Count byCenter = 0, byOther = 0;
};

static bool leavesSolution(const int* board, int removed) {
    uint64_t sums = 0, differences = 0;
    for (int i = 0, row = 0; i < n; i++) {
        if (i == removed) continue;
        int column = board[i] - (board[i] > board[removed]);
        uint64_t sum = 1ull << (column + row), difference = 1ull << (column - row + n);
        if ((sums & sum) || (differences & difference)) return false;
        sums |= sum, differences |= difference, row++;
    }
    return true;
}

static void judge(const int* board, Tally& tally) {
    const int last = n - 1, middle = n / 2;
    bool corner = board[0] == 0 || board[0] == last || board[last] == 0 || board[last] == last;
    bool center = n % 2 && board[middle] == middle;
    bool half = true, parent = corner;
    for (int i = 0; i < n && half; i++) half = board[last - i] == last - board[i];
    for (int i = 0; i < n && !parent; i++) parent = leavesSolution(board, i);
    const bool in[GROUPS] = {true, center, !center, !corner, half};
    for (int g = 0; g < GROUPS; g++) {
        if (in[g]) tally.total[g]++, tally.parent[g] += parent;
    }
    if (!half) return;
    bool other = false;
    for (int i = 0; i < middle && !other; i++) other = leavesSolution(board, i);
    tally.byOther += other;
    tally.byCenter += center && leavesSolution(board, middle);
}

// Fills the board row by row.
static void place(int row, unsigned columns, unsigned left, unsigned right, int* board, Tally& tally) {
    if (row == n) return judge(board, tally);
    for (unsigned safe = ((1u << n) - 1) & ~(columns | left | right); safe; safe &= safe - 1) {
        unsigned queen = safe & -safe;
        board[row] = __builtin_ctz(safe);
        place(row + 1, columns | queen, (left | queen) << 1, (right | queen) >> 1, board, tally);
    }
}

struct Lines {
    uint64_t columns = 0, sums = 0, differences = 0;
    bool add(int row, int column) {
        uint64_t c = 1ull << column, s = 1ull << (row + column), d = 1ull << (column - row + n);
        if ((columns & c) || (sums & s) || (differences & d)) return false;
        columns |= c, sums |= s, differences |= d;
        return true;
    }
};

// Fills a row and its half-turn image together, from the outside in.
static void placePair(int row, Lines lines, int* board, Tally& tally) {
    if (row == n / 2) return judge(board, tally);
    for (int column = 0; column < n; column++) {
        Lines next = lines;
        if (!next.add(row, column) || !next.add(n - 1 - row, n - 1 - column)) continue;
        board[row] = column, board[n - 1 - row] = n - 1 - column;
        placePair(row + 1, next, board, tally);
    }
}

int main(int argc, char** argv) {
    n = argc > 1 ? std::atoi(argv[1]) : 8;
    bool half = argc > 2;
    if (n < 4 || n > (half ? 27 : 18)) return std::fprintf(stderr, "n must be from 4 to 18, or 27 with half\n"), 1;

    std::vector<Tally> tallies(n * n);
    std::atomic<int> next{0};
    std::vector<std::thread> workers;
    for (unsigned w = 0; w < std::max(1u, std::thread::hardware_concurrency()); w++) {
        workers.emplace_back([&] {
            for (int job; (job = next++) < n * n;) {
                int board[32] = {job / n, job % n};
                Lines lines;
                if (!half) {
                    if (!lines.add(0, board[0]) || !lines.add(1, board[1])) continue;
                    unsigned first = 1u << board[0], second = 1u << board[1];
                    place(2, first | second, (first << 1 | second) << 1, (first >> 1 | second) >> 1, board, tallies[job]);
                    continue;
                }
                if (n % 2) lines.add(n / 2, board[n / 2] = n / 2);
                bool fits = true;
                for (int row = 0; row < 2 && fits; row++) {
                    int column = row ? job % n : job / n;
                    fits = lines.add(row, column) && lines.add(n - 1 - row, n - 1 - column);
                    board[row] = column, board[n - 1 - row] = n - 1 - column;
                }
                if (fits) placePair(2, lines, board, tallies[job]);
            }
        });
    }
    for (auto& worker : workers) worker.join();

    std::printf("n=%d\n", n);
    for (int g = half ? HALF_TURN : ALL; g < GROUPS; g++) {
        Count total = 0, parent = 0;
        for (const Tally& tally : tallies) total += tally.total[g], parent += tally.parent[g];
        std::printf("  %-16s %12llu, with a parent %11llu (%.2f%%)\n", NAMES[g], total, parent,
                    total ? 100.0 * parent / total : 0.0);
    }
    Count byCenter = 0, byOther = 0;
    for (const Tally& tally : tallies) byCenter += tally.byCenter, byOther += tally.byOther;
    std::printf("  half-turn, center queen removable: %llu, another queen removable: %llu\n", byCenter, byOther);
}
