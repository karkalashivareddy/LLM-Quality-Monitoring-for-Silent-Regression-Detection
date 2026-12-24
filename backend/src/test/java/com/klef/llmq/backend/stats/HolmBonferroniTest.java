package com.klef.llmq.backend.stats;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class HolmBonferroniTest {

    @Test
    void adjustSinglePValue() {
        double[] p = {0.03};
        double[] adj = HolmBonferroni.adjust(p);
        assertEquals(0.03, adj[0], 1e-10);
    }

    @Test
    void adjustMultiplePValues() {
        double[] p = {0.01, 0.02, 0.03, 0.04, 0.05};
        double[] adj = HolmBonferroni.adjust(p);
        assertEquals(0.05, adj[0], 1e-10);
        assertEquals(0.08, adj[1], 1e-10);
        assertEquals(0.09, adj[2], 1e-10);
        assertEquals(0.09, adj[3], 1e-10);
        assertEquals(0.09, adj[4], 1e-10);
    }

    @Test
    void adjustMonotonic() {
        double[] p = {0.001, 0.01, 0.05, 0.1, 0.5};
        double[] adj = HolmBonferroni.adjust(p);
        for (int i = 1; i < adj.length; i++) {
            assertTrue(adj[i] >= adj[i - 1] - 1e-10);
        }
    }

    @Test
    void adjustCappedAtOne() {
        double[] p = {0.5, 0.6, 0.7};
        double[] adj = HolmBonferroni.adjust(p);
        assertEquals(1.0, adj[0], 1e-10);
        assertEquals(1.0, adj[1], 1e-10);
        assertEquals(1.0, adj[2], 1e-10);
    }

    @Test
    void rejectAtAlpha() {
        double[] p = {0.01, 0.02, 0.03, 0.04, 0.05};
        boolean[] rej = HolmBonferroni.reject(p, 0.05);
        assertTrue(rej[0]);
        assertFalse(rej[1]);
        assertFalse(rej[2]);
        assertFalse(rej[3]);
        assertFalse(rej[4]);
    }

    @Test
    void rejectNoneWhenAllLarge() {
        double[] p = {0.1, 0.2, 0.3};
        boolean[] rej = HolmBonferroni.reject(p, 0.05);
        assertFalse(rej[0]);
        assertFalse(rej[1]);
        assertFalse(rej[2]);
    }

    @Test
    void rejectAllWhenAllSmall() {
        double[] p = {0.001, 0.002, 0.003};
        boolean[] rej = HolmBonferroni.reject(p, 0.05);
        assertTrue(rej[0]);
        assertTrue(rej[1]);
        assertTrue(rej[2]);
    }

    @Test
    void emptyArray() {
        double[] p = {};
        double[] adj = HolmBonferroni.adjust(p);
        assertEquals(0, adj.length);
        boolean[] rej = HolmBonferroni.reject(p, 0.05);
        assertEquals(0, rej.length);
    }

    @Test
    void singlePValueUnchanged() {
        double[] p = {0.03};
        double[] adj = HolmBonferroni.adjust(p);
        assertEquals(0.03, adj[0], 1e-10);
    }

    @Test
    void resultRecord() {
        double[] p = {0.01, 0.03};
        HolmBonferroni.Result r = HolmBonferroni.holmResult(p, 0.05);
        assertEquals(2, r.original().length);
        assertEquals(2, r.adjusted().length);
        assertEquals(2, r.rejected().length);
        assertTrue(r.rejected()[0]);
        assertTrue(r.rejected()[1]);
    }

    @Test
    void orderPreservation() {
        double[] p = {0.04, 0.01, 0.03, 0.02};
        double[] adj = HolmBonferroni.adjust(p);
        assertArrayEquals(new double[]{0.06, 0.04, 0.06, 0.06}, adj, 1e-12);
        for (int i = 0; i < adj.length; i++) {
            assertTrue(adj[i] >= p[i] - 1e-10);
        }
    }

    @Test
    void knownAnswerAccumulatesInSortedOrderAndRestoresInputOrder() {
        double[] input = {0.04, 0.001, 0.03};
        assertArrayEquals(new double[]{0.06, 0.003, 0.06}, HolmBonferroni.adjust(input), 1e-12);
        assertArrayEquals(new double[]{0.04, 0.001, 0.03}, input, 0.0, "input must not be mutated");
    }

    @Test
    void correctionIsPermutationEquivariant() {
        double[] input = {0.04, 0.001, 0.03, 0.2};
        double[] adjusted = HolmBonferroni.adjust(input);
        int[] permutation = {2, 0, 3, 1};
        double[] permuted = new double[input.length];
        for (int i = 0; i < input.length; i++) permuted[i] = input[permutation[i]];
        double[] correctedPermuted = HolmBonferroni.adjust(permuted);
        for (int i = 0; i < input.length; i++) {
            assertEquals(adjusted[permutation[i]], correctedPermuted[i], 1e-12);
        }
    }

    @Test
    void rejectsInvalidProbabilitiesAndAlpha() {
        assertThrows(IllegalArgumentException.class, () -> HolmBonferroni.adjust(null));
        assertThrows(IllegalArgumentException.class, () -> HolmBonferroni.adjust(new double[]{Double.NaN}));
        assertThrows(IllegalArgumentException.class, () -> HolmBonferroni.adjust(new double[]{-0.01}));
        assertThrows(IllegalArgumentException.class, () -> HolmBonferroni.adjust(new double[]{1.01}));
        assertThrows(IllegalArgumentException.class, () -> HolmBonferroni.reject(new double[]{0.1}, Double.NaN));
        assertThrows(IllegalArgumentException.class, () -> HolmBonferroni.reject(new double[]{0.1}, 1.0));
    }

    @Test
    void rejectsAdjustedPValueAtTheInclusiveAlphaBoundary() {
        assertTrue(HolmBonferroni.reject(new double[]{0.05}, 0.05)[0]);
    }
}
