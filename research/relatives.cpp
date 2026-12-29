// How far is each solution from the nearest solution one size smaller, when
// queens may be moved as well as removed? A move takes one entry out of the
// array and inserts another anywhere. The same question is asked of three
// other kinds of array, to see how much of the closeness is special to solutions.
//
//   g++ -O3 -march=native -pthread relatives.cpp -o relatives
//   ./relatives 12          every count for n = 12
//   ./relatives 16 fast     solutions only, up to one move
//   ./relatives 12 lineage  growth from n = 4 up to n = 12
#include <algorithm>
#include <array>
#include <atomic>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <numeric>
#include <random>
#include <set>
#include <thread>
#include <unordered_map>
#include <vector>

using Array = std::array<int8_t, 16>;
using Arrays = std::vector<Array>;
using Key = uint64_t;

// Every permutation of 0..n-1 with exactly `clashes` pairs of queens on a shared diagonal.
static void extend(Array& a, int n, int row, unsigned used, int clashes, Arrays& found) {
    if (row == n) {
        if (clashes == 0) found.push_back(a);
        return;
    }
    for (int value = 0; value < n; value++) {
        if (used >> value & 1) continue;
        int left = clashes;
        for (int i = 0; i < row && left >= 0; i++) left -= std::abs(a[i] - value) == row - i;
        if (left < 0) continue;
        a[row] = value;
        extend(a, n, row + 1, used | 1u << value, left, found);
    }
}

static Arrays withClashes(int n, int clashes) {
    std::vector<Arrays> parts(n);
    std::vector<std::thread> workers;
    for (int first = 0; first < n; first++) {
        workers.emplace_back([&, first] {
            Array a{};
            a[0] = first;
            extend(a, n, 1, 1u << first, clashes, parts[first]);
        });
    }
    for (auto& worker : workers) worker.join();
    Arrays all;
    for (auto& part : parts) all.insert(all.end(), part.begin(), part.end());
    return all;
}

static Array removeEntry(const Array& a, int n, int position) {
    Array rest{};
    for (int i = 0, j = 0; i < n; i++) {
        if (i != position) rest[j++] = a[i] - (a[i] > a[position]);
    }
    return rest;
}

static Key key(const Array& a, int n) {
    Key k = 1;
    for (int i = 0; i < n; i++) k = k << 4 | a[i];
    return k;
}

// An open-addressing hash set. Keys are never 0.
class KeySet {
    std::vector<Key> slots;
    Key mask = 0;
    Key slot(Key k) const { return (k * 0x9E3779B97F4A7C15ull) >> 20 & mask; }

public:
    explicit KeySet(std::vector<Key> keys) {
        std::sort(keys.begin(), keys.end());
        keys.erase(std::unique(keys.begin(), keys.end()), keys.end());
        size_t size = 16;
        while (size < keys.size() * 2) size *= 2;
        mask = size - 1;
        slots.assign(size, 0);
        for (Key k : keys) {
            Key s = slot(k);
            while (slots[s]) s = (s + 1) & mask;
            slots[s] = k;
        }
    }
    bool has(Key k) const {
        for (Key s = slot(k); slots[s]; s = (s + 1) & mask) {
            if (slots[s] == k) return true;
        }
        return false;
    }
};

// Everything left after removing `depth` entries from each array.
static KeySet remains(const Arrays& arrays, int n, int depth) {
    std::vector<Key> keys;
    auto walk = [&](auto&& self, const Array& a, int size, int from, int left) -> void {
        if (left == 0) return keys.push_back(key(a, size));
        for (int i = from; i < size; i++) self(self, removeEntry(a, size, i), size - 1, i, left - 1);
    };
    for (const Array& a : arrays) walk(walk, a, n, 0, depth);
    return KeySet(std::move(keys));
}

// Does removing `depth` entries from a leave something in the set?
static bool meets(const Array& a, int n, int from, int depth, const KeySet& set) {
    if (depth == 0) return set.has(key(a, n));
    for (int i = from; i < n; i++) {
        if (meets(removeEntry(a, n, i), n - 1, i, depth - 1, set)) return true;
    }
    return false;
}

static void report(const char* name, const Arrays& arrays, int n, const std::vector<KeySet>& smaller) {
    std::vector<std::atomic<size_t>> within(smaller.size());
    for (auto& w : within) w = 0;
    unsigned count = std::max(1u, std::thread::hardware_concurrency());
    std::vector<std::thread> workers;
    for (unsigned w = 0; w < count; w++) {
        workers.emplace_back([&, w] {
            for (size_t i = w; i < arrays.size(); i += count) {
                for (size_t moves = 0; moves < smaller.size(); moves++) {
                    if (!meets(arrays[i], n, 0, moves + 1, smaller[moves])) continue;
                    for (size_t m = moves; m < smaller.size(); m++) within[m]++;
                    break;
                }
            }
        });
    }
    for (auto& worker : workers) worker.join();
    std::printf("n=%d %-28s %9zu arrays", n, name, arrays.size());
    for (size_t moves = 0; moves < smaller.size(); moves++) {
        std::printf("  %zu moves: %zu (%.2f%%)", moves, within[moves].load(), 100.0 * within[moves] / arrays.size());
    }
    std::puts("");
}

static Arrays randomArrays(int n, size_t count, bool noNeighborClash) {
    std::mt19937_64 random(1);
    Arrays arrays;
    Array a{};
    std::iota(a.begin(), a.begin() + n, 0);
    while (arrays.size() < count) {
        std::shuffle(a.begin(), a.begin() + n, random);
        bool keep = true;
        for (int i = 0; noNeighborClash && i + 1 < n; i++) keep &= std::abs(a[i] - a[i + 1]) != 1;
        if (keep) arrays.push_back(a);
    }
    return arrays;
}

static Arrays symmetries(const Array& a, int n) {
    Arrays all;
    for (int s = 0; s < 8; s++) {
        Array b = a;
        if (s & 1) std::reverse(b.begin(), b.begin() + n);
        if (s & 2) for (int i = 0; i < n; i++) b[i] = n - 1 - b[i];
        if (s & 4) {
            Array c{};
            for (int i = 0; i < n; i++) c[b[i]] = i;
            b = c;
        }
        all.push_back(b);
    }
    return all;
}

static std::set<Array> fundamental(int n) {
    std::set<Array> all;
    for (const Array& a : withClashes(n, 0)) {
        Arrays same = symmetries(a, n);
        all.insert(*std::min_element(same.begin(), same.end()));
    }
    return all;
}

// Starts from n = 4 and keeps, at each size, the solutions one move or less from one already reached.
static void lineage(int last) {
    std::set<Array> before = fundamental(4), reached = before;
    for (int n = 5; n <= last; n++) {
        std::unordered_map<Key, std::vector<int>> owners;
        std::vector<char> ownerReached;
        for (const Array& a : before) {
            for (const Array& b : symmetries(a, n - 1)) {
                for (int i = 0; i < n - 1; i++) owners[key(removeEntry(b, n - 1, i), n - 2)].push_back(ownerReached.size());
            }
            ownerReached.push_back(reached.count(a));
        }
        std::set<Array> now = fundamental(n), next;
        std::vector<size_t> relatives;
        for (const Array& a : now) {
            std::set<int> close;
            for (int i = 0; i < n; i++) {
                Array b = removeEntry(a, n, i);
                for (int j = i; j < n - 1; j++) {
                    auto found = owners.find(key(removeEntry(b, n - 1, j), n - 2));
                    if (found != owners.end()) close.insert(found->second.begin(), found->second.end());
                }
            }
            for (int owner : close) if (ownerReached[owner]) next.insert(a);
            relatives.push_back(close.size());
        }
        std::sort(relatives.begin(), relatives.end());
        std::printf("n=%d fundamental: %zu, reached from n=4: %zu, median number of close relatives: %zu\n", n, now.size(),
                    next.size(), relatives[relatives.size() / 2]);
        std::fflush(stdout);
        before = now, reached = next;
    }
}

int main(int argc, char** argv) {
    int n = argc > 1 ? std::atoi(argv[1]) : 10;
    if (n < 5 || n > 16) return std::fprintf(stderr, "n must be from 5 to 16\n"), 1;
    if (argc > 2 && !std::strcmp(argv[2], "lineage")) return lineage(n), 0;
    bool fast = argc > 2;
    Arrays smallerSolutions = withClashes(n - 1, 0);
    std::vector<KeySet> smaller;
    for (int moves = 0; moves < (fast ? 2 : 3); moves++) smaller.push_back(remains(smallerSolutions, n - 1, moves));
    report("solutions", withClashes(n, 0), n, smaller);
    if (fast) return 0;
    smaller.pop_back();
    report("one clash", withClashes(n, 1), n, smaller);
    report("random, no neighbor clash", randomArrays(n, 1000000, true), n, smaller);
    report("random", randomArrays(n, 1000000, false), n, smaller);
}
