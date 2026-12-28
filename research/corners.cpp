// For each square of the board, counts the solutions with a queen there and how
// many of those queens can be removed to leave a solution one size smaller.
//
//   g++ -O3 -march=native corners.cpp -o corners && ./corners 14
#include <cstdio>
#include <cstdlib>

using Count = unsigned long long;

static int n;
static Count queens[20][20], removable[20][20];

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

static void place(int row, unsigned columns, unsigned left, unsigned right, int* board) {
    if (row == n) {
        for (int i = 0; i < n; i++) queens[i][board[i]]++, removable[i][board[i]] += leavesSolution(board, i);
        return;
    }
    for (unsigned safe = ((1u << n) - 1) & ~(columns | left | right); safe; safe &= safe - 1) {
        board[row] = __builtin_ctz(safe);
        unsigned queen = safe & -safe;
        place(row + 1, columns | queen, (left | queen) << 1, (right | queen) >> 1, board);
    }
}

int main(int argc, char** argv) {
    n = argc > 1 ? std::atoi(argv[1]) : 8;
    if (n < 2 || n > 16) return std::fprintf(stderr, "n must be from 2 to 16\n"), 1;
    int board[20];
    place(0, 0, 0, 0, board);

    Count total = 0, corner = 0, near = 0;
    for (int row = 0; row < n; row++) {
        for (int column = 0; column < n; column++) {
            std::printf("%llu/%llu ", removable[row][column], queens[row][column]);
            int steps = (row < n - 1 - row ? row : n - 1 - row) + (column < n - 1 - column ? column : n - 1 - column);
            total += removable[row][column];
            if (steps == 0) corner += removable[row][column];
            if (steps <= 3) near += removable[row][column];
        }
        std::puts("");
    }
    std::printf("removable queens: %llu, in a corner: %.1f%%, within 3 steps of one: %.1f%%\n", total,
                total ? 100.0 * corner / total : 0, total ? 100.0 * near / total : 0);
}
