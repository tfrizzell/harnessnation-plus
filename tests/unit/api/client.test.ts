import { describe, expect, it, vi } from 'vitest';
import '@mocks/fetch';

import type { Ancestor, Horse, Progeny, ProgenyReport, Race } from '@domain';
import { api } from '@api';

describe(`getHorse`, () => {
    describe('parsing', () => {
        it.each(
            [
                {
                    id: 14,
                    expected: {
                        id: 14,
                        name: 'Astronomical',
                        sire: null,
                        dam: null,
                        damSire: null,
                        breeder: { id: 4, name: 'Apex Racing Stable' },
                        owner: { id: 4, name: 'Apex Racing Stable' },
                        age: 21,
                        gender: 'male',
                        gait: 'pace',
                        trackSize: 'half mile',
                        stable: 'retired',
                        starts: 35,
                        wins: 17,
                        places: 5,
                        shows: 4,
                        earnings: 769_474,
                        stakesEarnings: 353_724,
                        stakesFinalStarts: 7,
                        stakesFinalWins: 1,
                        stakesFinalPlaces: 0,
                        stakesFinalShows: 1,
                        stakesFinalEarnings: 191_500,
                        mark: 115.57,
                        breedingGrade: 'A',
                        hallOfFame: true,
                        overallAwardWinner: true,
                        conferenceAwardWinner: false,
                        stakesWinner: true,
                        stakesRunnerUp: false,
                        stakesThirdPlace: true,
                    }
                },
                {
                    id: 151,
                    expected: {
                        id: 151,
                        name: 'Anndrovette',
                        sire: null,
                        dam: null,
                        damSire: null,
                        breeder: { id: 4, name: 'Apex Racing Stable' },
                        owner: { id: 10, name: 'Midnight Racing' },
                        age: 21,
                        gender: 'female',
                        gait: 'pace',
                        trackSize: 'full mile',
                        stable: 'retired',
                        starts: 86,
                        wins: 41,
                        places: 21,
                        shows: 10,
                        earnings: 1_722_625,
                        stakesEarnings: 573_125,
                        stakesFinalStarts: 14,
                        stakesFinalWins: 1,
                        stakesFinalPlaces: 2,
                        stakesFinalShows: 5,
                        stakesFinalEarnings: 367_500,
                        mark: 111.66,
                        breedingGrade: 'B',
                        hallOfFame: false,
                        overallAwardWinner: false,
                        conferenceAwardWinner: false,
                        stakesWinner: true,
                        stakesRunnerUp: true,
                        stakesThirdPlace: true,
                    }
                },
                {
                    id: 10474,
                    expected: {
                        id: 10474,
                        name: 'Readly Express',
                        sire: null,
                        dam: null,
                        damSire: null,
                        breeder: { id: 3, name: 'Ridge Stables' },
                        owner: { id: 654, name: 'Stoeterij Van Reker' },
                        age: 21,
                        gender: 'male',
                        gait: 'trot',
                        trackSize: 'half mile',
                        stable: 'retired',
                        starts: 15,
                        wins: 10,
                        places: 3,
                        shows: 2,
                        earnings: 772_875,
                        stakesEarnings: 570_375,
                        stakesFinalStarts: 3,
                        stakesFinalWins: 1,
                        stakesFinalPlaces: 1,
                        stakesFinalShows: 1,
                        stakesFinalEarnings: 422_500,
                        mark: 122.63,
                        breedingGrade: 'A+',
                        hallOfFame: true,
                        overallAwardWinner: true,
                        conferenceAwardWinner: true,
                        stakesWinner: true,
                        stakesRunnerUp: true,
                        stakesThirdPlace: true,
                    }
                },
                {
                    id: 15729,
                    expected: {
                        id: 15729,
                        name: 'Fighter Apex',
                        sire: { id: 13, name: 'Shadow Play' },
                        dam: { id: 444, name: 'Kintsukuroi' },
                        damSire: null,
                        breeder: { id: 4, name: 'Apex Racing Stable' },
                        owner: { id: 4, name: 'Apex Racing Stable' },
                        age: 21,
                        gender: 'male',
                        gait: 'pace',
                        trackSize: 'full mile',
                        stable: 'retired',
                        starts: 57,
                        wins: 22,
                        places: 19,
                        shows: 2,
                        earnings: 1_125_637,
                        stakesEarnings: 447_137,
                        stakesFinalStarts: 10,
                        stakesFinalWins: 0,
                        stakesFinalPlaces: 2,
                        stakesFinalShows: 1,
                        stakesFinalEarnings: 223_750,
                        mark: 112.43,
                        breedingGrade: 'B',
                        hallOfFame: false,
                        overallAwardWinner: false,
                        conferenceAwardWinner: true,
                        stakesWinner: false,
                        stakesRunnerUp: true,
                        stakesThirdPlace: true,
                    }
                },
                {
                    id: 26326,
                    expected: {
                        id: 26326,
                        name: 'Leader Apex',
                        sire: { id: 15729, name: 'Fighter Apex' },
                        dam: { id: 186, name: 'SimpleS Annie' },
                        damSire: null,
                        breeder: { id: 4, name: 'Apex Racing Stable' },
                        owner: { id: 4158, name: 'Fast Layne Racing' },
                        age: 21,
                        gender: 'male',
                        gait: 'pace',
                        trackSize: 'full mile',
                        stable: 'retired',
                        starts: 81,
                        wins: 29,
                        places: 12,
                        shows: 14,
                        earnings: 2_081_413,
                        stakesEarnings: 1_495_913,
                        stakesFinalStarts: 21,
                        stakesFinalWins: 3,
                        stakesFinalPlaces: 3,
                        stakesFinalShows: 3,
                        stakesFinalEarnings: 895_400,
                        mark: 111.75,
                        breedingGrade: 'D+',
                        hallOfFame: false,
                        overallAwardWinner: false,
                        conferenceAwardWinner: false,
                        stakesWinner: true,
                        stakesRunnerUp: true,
                        stakesThirdPlace: true,
                    }
                },
                {
                    id: 75756,
                    expected: {
                        id: 75756,
                        name: 'Zanjero Apex',
                        sire: { id: 53494, name: 'Called Out' },
                        dam: { id: 35324, name: 'Obliquity Apex' },
                        damSire: { id: 19890, name: 'Iwan Apex' },
                        breeder: { id: 4, name: 'Apex Racing Stable' },
                        owner: { id: 4, name: 'Apex Racing Stable' },
                        age: 13,
                        gender: 'male',
                        gait: 'trot',
                        trackSize: 'full mile',
                        stable: 'breeding',
                        starts: 34,
                        wins: 15,
                        places: 3,
                        shows: 5,
                        earnings: 960_300,
                        stakesEarnings: 620_800,
                        stakesFinalStarts: 6,
                        stakesFinalWins: 1,
                        stakesFinalPlaces: 1,
                        stakesFinalShows: 0,
                        stakesFinalEarnings: 327_500,
                        mark: 119.64,
                        breedingGrade: 'C',
                        hallOfFame: false,
                        overallAwardWinner: false,
                        conferenceAwardWinner: false,
                        stakesWinner: true,
                        stakesRunnerUp: true,
                        stakesThirdPlace: false,
                    }
                },
            ] as Array<{ id: number, expected: Horse }>
        )('parses horse data for ID $id', async ({ id, expected }) => {
            await expect(api.getHorse(id)).resolves.toEqual(expected);
        });
    });

    describe('requests', () => {
        it('requests horse details for the specified ID', async () => {
            const fetchSpy = vi.spyOn(globalThis, 'fetch')
                .mockResolvedValue(new Response('<html></html>'));

            try {
                await api.getHorse(123).catch(() => { });
                expect(fetchSpy).toHaveBeenCalledTimes(1);

                expect(fetchSpy).toHaveBeenCalledWith(
                    'https://www.harnessnation.com/horse/123',
                    { referrer: 'https://www.harnessnation.com/' }
                );
            } finally {
                fetchSpy.mockRestore();
            }
        });
    });
});

describe(`getPedigree`, () => {
    describe('parsing', () => {
        type AncestorMap = Record<number, Ancestor>;

        const createdPedigree = Array(30).fill(0).map<Ancestor>((_, i) => ({
            type: i % 2 === 0 ? 'sire' : 'dam',
            generation: Math.floor(Math.log2(i + 2)),
            position: i,
        }));

        const createdPedigreeObj = createdPedigree
            .reduce<AncestorMap>((obj, ancestor) => ({
                ...obj,
                [ancestor.position]: ancestor,
            }), {});

        function makePedigree(...ancestors: Array<Ancestor>): Array<Ancestor> {
            return Object.values({
                ...createdPedigreeObj,
                ...ancestors.reduce<AncestorMap>((obj, ancestor) => ({
                    ...obj,
                    [ancestor.position]: ancestor
                }), {})
            }).sort((a, b) => a.position - b.position);
        }

        it.each(
            [
                { id: 14, expected: makePedigree() },
                { id: 151, expected: makePedigree() },
                { id: 10474, expected: makePedigree() },
                {
                    id: 15729,
                    expected: makePedigree(
                        { id: 13, name: 'Shadow Play', mark: 121.57, hallOfFame: false, overallAwardWinner: false, conferenceAwardWinner: false, stakesWinner: false, stakesRunnerUp: false, stakesThirdPlace: false, type: 'sire', generation: 1, position: 0, },
                        { id: 444, name: 'Kintsukuroi', mark: 112.98, hallOfFame: false, overallAwardWinner: false, conferenceAwardWinner: false, stakesWinner: false, stakesRunnerUp: false, stakesThirdPlace: true, type: 'dam', generation: 1, position: 1, },
                    )
                },
                {
                    id: 26326,
                    expected: makePedigree(
                        { id: 15729, name: 'Fighter Apex', mark: 112.43, hallOfFame: false, overallAwardWinner: false, conferenceAwardWinner: true, stakesWinner: false, stakesRunnerUp: true, stakesThirdPlace: true, type: 'sire', generation: 1, position: 0, },
                        { id: 186, name: 'SimpleS Annie', mark: 112.48, hallOfFame: true, overallAwardWinner: false, conferenceAwardWinner: false, stakesWinner: false, stakesRunnerUp: false, stakesThirdPlace: false, type: 'dam', generation: 1, position: 1, },
                        { id: 13, name: 'Shadow Play', mark: 121.57, hallOfFame: false, overallAwardWinner: false, conferenceAwardWinner: false, stakesWinner: false, stakesRunnerUp: false, stakesThirdPlace: false, type: 'sire', generation: 2, position: 2, },
                        { id: 444, name: 'Kintsukuroi', mark: 112.98, hallOfFame: false, overallAwardWinner: false, conferenceAwardWinner: false, stakesWinner: false, stakesRunnerUp: false, stakesThirdPlace: true, type: 'dam', generation: 2, position: 3, },
                    )
                },
                {
                    id: 75756,
                    expected: makePedigree(
                        { id: 53494, name: 'Called Out', mark: 119.88, hallOfFame: true, overallAwardWinner: true, conferenceAwardWinner: true, stakesWinner: true, stakesRunnerUp: true, stakesThirdPlace: true, type: 'sire', generation: 1, position: 0 },
                        { id: 35324, name: 'Obliquity Apex', mark: 119.85, hallOfFame: false, overallAwardWinner: false, conferenceAwardWinner: false, stakesWinner: true, stakesRunnerUp: true, stakesThirdPlace: false, type: 'dam', generation: 1, position: 1 },
                        { id: 9293, name: 'Wally S', mark: 119.70, hallOfFame: true, overallAwardWinner: true, conferenceAwardWinner: true, stakesWinner: true, stakesRunnerUp: true, stakesThirdPlace: true, type: 'sire', generation: 2, position: 2 },
                        { id: 25613, name: 'One Bad Call Me Out', mark: 119.18, hallOfFame: true, overallAwardWinner: false, conferenceAwardWinner: false, stakesWinner: true, stakesRunnerUp: false, stakesThirdPlace: false, type: 'dam', generation: 2, position: 3 },
                        { id: 19890, name: 'Iwan Apex', mark: 119.14, hallOfFame: false, overallAwardWinner: false, conferenceAwardWinner: false, stakesWinner: true, stakesRunnerUp: true, stakesThirdPlace: true, type: 'sire', generation: 2, position: 4 },
                        { id: 4596, name: 'SR Moshannon Sanitarium', mark: 117.44, hallOfFame: false, overallAwardWinner: false, conferenceAwardWinner: false, stakesWinner: false, stakesRunnerUp: false, stakesThirdPlace: false, type: 'dam', generation: 2, position: 5 },
                        { id: 684, name: 'Just Call Me Sparky', mark: 124.18, hallOfFame: false, overallAwardWinner: true, conferenceAwardWinner: false, stakesWinner: false, stakesRunnerUp: false, stakesThirdPlace: false, type: 'sire', generation: 3, position: 8 },
                        { id: 643, name: 'Tap Out', mark: 119.88, hallOfFame: true, overallAwardWinner: true, conferenceAwardWinner: true, stakesWinner: true, stakesRunnerUp: false, stakesThirdPlace: false, type: 'dam', generation: 3, position: 9 },
                        { id: 4845, name: 'Major Shakeover', mark: 117.67, hallOfFame: false, overallAwardWinner: false, conferenceAwardWinner: false, stakesWinner: true, stakesRunnerUp: true, stakesThirdPlace: false, type: 'sire', generation: 3, position: 10 },
                        { id: 14178, name: 'Esther Apex', mark: 119.95, hallOfFame: false, overallAwardWinner: false, conferenceAwardWinner: false, stakesWinner: false, stakesRunnerUp: false, stakesThirdPlace: false, type: 'dam', generation: 3, position: 11 },
                        { id: 764, name: 'Carlos Danger', mark: 120.26, hallOfFame: false, overallAwardWinner: false, conferenceAwardWinner: false, stakesWinner: false, stakesRunnerUp: true, stakesThirdPlace: false, type: 'sire', generation: 4, position: 24 },
                        { id: 15, name: 'Go West', mark: 118.51, hallOfFame: false, overallAwardWinner: true, conferenceAwardWinner: false, stakesWinner: true, stakesRunnerUp: false, stakesThirdPlace: true, type: 'dam', generation: 4, position: 25 },
                    )
                },
            ] as Array<{ id: number, expected: Array<Ancestor> }>
        )('parses pedigree data for horse ID $id', async ({ id, expected }) => {
            await expect(api.getPedigree(id)).resolves.toEqual(expected);
        });
    });

    describe('requests', () => {
        it('requests pedigree for the specified horse ID', async () => {
            const fetchSpy = vi.spyOn(globalThis, 'fetch')
                .mockResolvedValue(new Response('<html></html>'));

            try {
                await api.getPedigree(123);
                expect(fetchSpy).toHaveBeenCalledTimes(1);

                expect(fetchSpy).toHaveBeenCalledWith(
                    'https://www.harnessnation.com/horse/123/details/pedigree',
                    { referrer: 'https://www.harnessnation.com/' }
                );
            } finally {
                fetchSpy.mockRestore();
            }
        });
    });
});

describe(`getProgenyList`, () => {
    describe('parsing', () => {
        it.each(
            [
                {
                    id: 151,
                    expectedCount: 6,
                    expectedProgeny: [
                        {
                            id: 25703,
                            name: 'Creatine',
                            sire: { id: 4922, name: 'Some Former Rainbow' },
                            dam: { id: 151, name: 'Anndrovette' },
                            breeder: { id: 10, name: 'Midnight Racing' },
                            owner: { id: 10, name: 'Midnight Racing' },
                            age: 21,
                            gender: 'female',
                            stable: 'retired',
                            starts: 1,
                            wins: 0,
                            places: 0,
                            shows: 0,
                            earnings: 0,
                            stakesEarnings: 0,
                            stakesFinalEarnings: 0,
                            mark: null,
                            breedingGrade: null,
                            hallOfFame: false,
                            overallAwardWinner: false,
                            conferenceAwardWinner: false,
                            stakesWinner: false,
                            stakesRunnerUp: false,
                            stakesThirdPlace: false,
                        },
                        {
                            id: 19384,
                            name: 'Hysteria Apex',
                            sire: { id: 1945, name: 'Presidential Ball' },
                            dam: { id: 151, name: 'Anndrovette' },
                            breeder: { id: 4, name: 'Apex Racing Stable' },
                            owner: { id: 337, name: 'Warhorse Breeding and Foal Training Center' },
                            age: 21,
                            gender: 'female',
                            stable: 'retired',
                            starts: 19,
                            wins: 13,
                            places: 2,
                            shows: 3,
                            earnings: 308_650,
                            stakesEarnings: 0,
                            stakesFinalEarnings: 0,
                            mark: 112.79,
                            breedingGrade: 'B+',
                            hallOfFame: false,
                            overallAwardWinner: false,
                            conferenceAwardWinner: false,
                            stakesWinner: false,
                            stakesRunnerUp: false,
                            stakesThirdPlace: false,
                        }
                    ]
                },
                {
                    id: 75756,
                    expectedCount: 43,
                    expectedProgeny: [
                        {
                            id: 90532,
                            name: 'Darwin Apex',
                            sire: { id: 75756, name: 'Zanjero Apex' },
                            dam: { id: 38010, name: 'Pacific Apex' },
                            breeder: { id: 4, name: 'Apex Racing Stable' },
                            owner: null,
                            age: 9,
                            gender: 'male',
                            stable: 'retired',
                            starts: 8,
                            wins: 2,
                            places: 4,
                            shows: 1,
                            earnings: 27_125,
                            stakesEarnings: 0,
                            stakesFinalEarnings: 0,
                            mark: 124.26,
                            breedingGrade: null,
                            hallOfFame: false,
                            overallAwardWinner: false,
                            conferenceAwardWinner: false,
                            stakesWinner: false,
                            stakesRunnerUp: false,
                            stakesThirdPlace: false,
                        },
                        {
                            id: 94840,
                            name: 'Eclipse Apex',
                            sire: { id: 75756, name: 'Zanjero Apex' },
                            dam: { id: 69931, name: 'Xian Apex' },
                            breeder: { id: 4, name: 'Apex Racing Stable' },
                            owner: { id: 4, name: 'Apex Racing Stable' },
                            age: 8,
                            gender: 'female',
                            gait: 'trot',
                            trackSize: 'full mile',
                            stable: 'main',
                            starts: 74,
                            wins: 34,
                            places: 11,
                            shows: 9,
                            earnings: 3_411_700,
                            stakesEarnings: 2_907_700,
                            stakesFinalEarnings: 1_941_000,
                            mark: 120.41,
                            breedingGrade: null,
                            hallOfFame: true,
                            overallAwardWinner: true,
                            conferenceAwardWinner: true,
                            stakesWinner: true,
                            stakesRunnerUp: true,
                            stakesThirdPlace: true,
                        }
                    ]
                },
            ] as Array<{ id: number, expectedCount: number, expectedProgeny: Array<Progeny> }>
        )('parses and deduplicates progeny for horse ID $id', async ({ id, expectedCount, expectedProgeny }) => {
            const progeny = await api.getProgenyList(id);
            expect(progeny.length).toBe(expectedCount);
            expect(progeny).toEqual(expect.arrayContaining(expectedProgeny));
        });
    });

    describe('requests', () => {
        it('requests progeny list for the specified horse ID', async () => {
            const fetchSpy = vi.spyOn(globalThis, 'fetch')
                .mockImplementation(() => Promise.resolve(new Response('1301 of 1301 foals')));

            try {
                await api.getProgenyList(123);
                expect(fetchSpy).toHaveBeenCalledTimes(14);

                for (let page = 1; page <= 14; page++) {
                    expect(fetchSpy).toHaveBeenNthCalledWith(
                        page,
                        `https://www.harnessnation.com/horse/123/details/progeny?sort=horse_name&direction=asc&per_page=100&page=${page}`,
                        { referrer: 'https://www.harnessnation.com/' }
                    );
                }
            } finally {
                fetchSpy.mockRestore();
            }
        });
    });
});

describe(`getProgenyReport`, () => {
    describe('parsing', () => {
        it.each(
            [
                {
                    id: 14,
                    expected: {
                        totalFoals: 772,
                        totalFemale: 392,
                        totalMale: 380,
                        totalStarters: 659,
                        totalWinners: 599,
                        totalPlacers: 634,
                        totalEarnings: 232_729_214,
                        lifetimeStarts: 17_694,
                        lifetimeFirsts: 7540,
                        lifetimeSeconds: 4341,
                        lifetimeThirds: 2508,
                        stakesEarnings: 42_357_614,
                        stakesFinalsStarters: 185,
                        stakesFinalsWinners: 35,
                        stakesFinalsPlacers: 63,
                        stakesFinalsStarts: 723,
                        stakesFinalsFirsts: 94,
                        stakesFinalsSeconds: 63,
                        stakesFinalsThirds: 68,
                        stakesFinalsEarnings: 24_601_000,
                    }
                },
                {
                    id: 151,
                    expected: {
                        totalFoals: 6,
                        totalFemale: 4,
                        totalMale: 2,
                        totalStarters: 5,
                        totalWinners: 4,
                        totalPlacers: 4,
                        totalEarnings: 742_400,
                        lifetimeStarts: 82,
                        lifetimeFirsts: 39,
                        lifetimeSeconds: 19,
                        lifetimeThirds: 13,
                        stakesEarnings: 0,
                        stakesFinalsStarters: 0,
                        stakesFinalsWinners: 0,
                        stakesFinalsPlacers: 0,
                        stakesFinalsStarts: 0,
                        stakesFinalsFirsts: 0,
                        stakesFinalsSeconds: 0,
                        stakesFinalsThirds: 0,
                        stakesFinalsEarnings: 0,
                    }
                },
                {
                    id: 10474,
                    expected: {
                        totalFoals: 1207,
                        totalFemale: 633,
                        totalMale: 574,
                        totalStarters: 1035,
                        totalWinners: 945,
                        totalPlacers: 992,
                        totalEarnings: 355_356_168,
                        lifetimeStarts: 27_056,
                        lifetimeFirsts: 10_869,
                        lifetimeSeconds: 6617,
                        lifetimeThirds: 3921,
                        stakesEarnings: 71_637_218,
                        stakesFinalsStarters: 273,
                        stakesFinalsWinners: 41,
                        stakesFinalsPlacers: 91,
                        stakesFinalsStarts: 1086,
                        stakesFinalsFirsts: 128,
                        stakesFinalsSeconds: 104,
                        stakesFinalsThirds: 97,
                        stakesFinalsEarnings: 38_801_800,
                    }
                },
                {
                    id: 15729,
                    expected: {
                        totalFoals: 91,
                        totalFemale: 45,
                        totalMale: 46,
                        totalStarters: 72,
                        totalWinners: 65,
                        totalPlacers: 70,
                        totalEarnings: 26_303_180,
                        lifetimeStarts: 2015,
                        lifetimeFirsts: 733,
                        lifetimeSeconds: 508,
                        lifetimeThirds: 319,
                        stakesEarnings: 7_398_355,
                        stakesFinalsStarters: 10,
                        stakesFinalsWinners: 3,
                        stakesFinalsPlacers: 3,
                        stakesFinalsStarts: 76,
                        stakesFinalsFirsts: 12,
                        stakesFinalsSeconds: 11,
                        stakesFinalsThirds: 9,
                        stakesFinalsEarnings: 4_406_150,
                    }
                },
                {
                    id: 26326,
                    expected: {
                        totalFoals: 99,
                        totalFemale: 46,
                        totalMale: 53,
                        totalStarters: 60,
                        totalWinners: 37,
                        totalPlacers: 49,
                        totalEarnings: 10_049_913,
                        lifetimeStarts: 1108,
                        lifetimeFirsts: 357,
                        lifetimeSeconds: 286,
                        lifetimeThirds: 199,
                        stakesEarnings: 300_913,
                        stakesFinalsStarters: 4,
                        stakesFinalsWinners: 0,
                        stakesFinalsPlacers: 0,
                        stakesFinalsStarts: 7,
                        stakesFinalsFirsts: 0,
                        stakesFinalsSeconds: 0,
                        stakesFinalsThirds: 0,
                        stakesFinalsEarnings: 0,
                    }
                },
                {
                    id: 75756,
                    expected: {
                        totalFoals: 43,
                        totalFemale: 23,
                        totalMale: 20,
                        totalStarters: 32,
                        totalWinners: 24,
                        totalPlacers: 31,
                        totalEarnings: 9_283_875,
                        lifetimeStarts: 742,
                        lifetimeFirsts: 261,
                        lifetimeSeconds: 200,
                        lifetimeThirds: 120,
                        stakesEarnings: 2_638_425,
                        stakesFinalsStarters: 5,
                        stakesFinalsWinners: 1,
                        stakesFinalsPlacers: 1,
                        stakesFinalsStarts: 31,
                        stakesFinalsFirsts: 7,
                        stakesFinalsSeconds: 2,
                        stakesFinalsThirds: 4,
                        stakesFinalsEarnings: 1_453_500,
                    }
                },
            ] as Array<{ id: number, expected: ProgenyReport }>
        )('parses progeny report for horse ID $id', async ({ id, expected }) => {
            await expect(api.getProgenyReport(id)).resolves.toEqual(expected);
        });
    });

    describe('requests', () => {
        it('requests progeny report for the specified horse ID', async () => {
            const fetchSpy = vi.spyOn(globalThis, 'fetch')
                .mockResolvedValue(new Response('<html></html>'));

            try {
                await api.getProgenyReport(123).catch(() => { });
                expect(fetchSpy).toHaveBeenCalledTimes(1);

                expect(fetchSpy).toHaveBeenCalledWith(
                    'https://www.harnessnation.com/horse/123/details/progeny-report',
                    { referrer: 'https://www.harnessnation.com/' }
                );
            } finally {
                fetchSpy.mockRestore();
            }
        });
    });
});

describe(`getRaceHistory`, () => {
    describe('parsing', () => {
        it.each(
            [
                {
                    id: 14,
                    expectedCount: 35,
                    expectedRaces: [
                        { id: 49652, date: new Date('2017-10-26'), conference: 'EU', name: 'Open', stake: false, elim: false, age: '5yo+', condition: 'Males', gait: 'pace', trackSize: 'half mile', trackCondition: 'sloppy', purse: 50_000, finish: 1, time: 118.23, earnings: 25_000 },
                    ]
                },
                {
                    id: 151,
                    expectedCount: 86,
                    expectedRaces: [
                        { id: 80402, date: new Date('2018-01-05'), conference: 'CA', name: 'Open', stake: false, elim: false, age: '5yo+', condition: 'Females', gait: 'pace', trackSize: 'full mile', trackCondition: 'fast', purse: 50_000, finish: 2, time: 114.44, earnings: 12_500 },
                        { id: 79538, date: new Date('2017-12-24'), conference: 'EU', name: 'European Pacing Championship for Mares', stake: true, elim: false, age: '4yo+', condition: 'Females', gait: 'pace', trackSize: 'full mile', trackCondition: 'slow', purse: 200_000, finish: 2, time: 113.91, earnings: 50_000 },
                        { id: 70232, date: new Date('2017-12-03'), conference: 'AU', name: 'Ladyship Mile', stake: true, elim: true, age: '4yo+', condition: 'Females', gait: 'pace', trackSize: 'full mile', trackCondition: 'fast', purse: 87_500, finish: 3, time: 113.02, earnings: 10_500 },
                    ]
                },
                {
                    id: 10474,
                    expectedCount: 15,
                    expectedRaces: [
                        { id: 135575, date: new Date('2018-09-12'), conference: 'CA', name: 'Optional Claiming $75,000', stake: false, elim: false, age: '2-4yo', condition: 'Males', gait: 'trot', trackSize: 'half mile', trackCondition: 'fast', purse: 30_000, finish: 1, time: 122.96, earnings: 15_000 },
                        { id: 86737, date: new Date('2018-02-03'), conference: 'US', name: 'Maiden Open', stake: false, elim: false, age: '2yo', condition: 'Males', gait: 'trot', trackSize: 'half mile', trackCondition: 'good', purse: 50_000, finish: 1, time: 127.08, earnings: 25_000 },
                    ]
                },
                {
                    id: 15729,
                    expectedCount: 57,
                    expectedRaces: [
                        { id: 223040, date: new Date('2019-08-21'), conference: 'CA', name: 'Open', stake: false, elim: false, age: '2-4yo', condition: 'Males', gait: 'pace', trackSize: 'full mile', trackCondition: 'fast', purse: 50_000, finish: 1, time: 112.43, earnings: 25_000 },
                        { id: 206275, date: new Date('2019-06-08'), conference: 'CA', name: 'Australasian Pacing Derby', stake: true, elim: false, age: '3yo', condition: 'Open', gait: 'pace', trackSize: 'full mile', trackCondition: 'fast', purse: 200_000, finish: 10, time: 114.71, earnings: 0 },
                    ]
                },
                {
                    id: 26326,
                    expectedCount: 81,
                    expectedRaces: [
                        { id: 499874, date: new Date('2022-05-11'), conference: 'CA', name: 'Open', stake: false, elim: false, age: '5yo+', condition: 'Males', gait: 'pace', trackSize: 'full mile', trackCondition: 'fast', purse: 50_000, finish: 3, time: 115.63, earnings: 6_000 },
                        { id: 500471, date: new Date('2022-05-04'), conference: 'US', name: 'Fillybuster Stakes', stake: true, elim: false, age: '6yo+', condition: 'Open', gait: 'pace', trackSize: 'full mile', trackCondition: 'slow', purse: 250_000, finish: 11, time: 114.13, earnings: 0 },
                        { id: 324356, date: new Date('2020-09-12'), conference: 'CA', name: 'Metro Pace', stake: true, elim: true, age: '2yo', condition: 'Open', gait: 'pace', trackSize: 'full mile', trackCondition: 'sloppy', purse: 218_750, finish: 4, time: 113.97, earnings: 17_500 },
                    ]
                },
                {
                    id: 75756,
                    expectedCount: 34,
                    expectedRaces: [
                        { id: 770544, date: new Date('2024-10-01'), conference: 'CA', name: 'Open', stake: false, elim: false, age: '5yo+', condition: 'Males', gait: 'trot', trackSize: 'full mile', trackCondition: 'fast', purse: 50_000, finish: 1, time: 119.64, earnings: 25_000 },
                        { id: 760504, date: new Date('2024-08-18'), conference: 'US', name: 'The Centaur Stakes', stake: true, elim: true, age: '4-5yo', condition: 'Open', gait: 'trot', trackSize: 'full mile', trackCondition: 'fast', purse: 70_000, finish: 5, time: 122.56, earnings: 3500 },
                        { id: 744057, date: new Date('2024-06-30'), conference: 'US', name: 'Romulan Stakes', stake: true, elim: false, age: '3yo', condition: 'Open', gait: 'trot', trackSize: 'full mile', trackCondition: 'sloppy', purse: 1_000_000, finish: 10, time: 124.68, earnings: 0 },
                    ]
                },
            ] as Array<{ id: number, expectedCount: number, expectedRaces: Array<Race> }>
        )('parses race history for horse ID $id', async ({ id, expectedCount, expectedRaces }) => {
            const races = await api.getRaceHistory(id);
            expect(races.length).toBe(expectedCount)
            expect(races).toEqual(expect.arrayContaining(expectedRaces));
        });
    });

    describe('requests', () => {
        it('requests race history for the specified horse ID', async () => {
            const fetchSpy = vi.spyOn(globalThis, 'fetch')
                .mockResolvedValue(new Response('<html></html>'));

            try {
                await api.getRaceHistory(123);
                expect(fetchSpy).toHaveBeenCalledTimes(1);

                expect(fetchSpy).toHaveBeenCalledWith(
                    'https://www.harnessnation.com/horse/123/details/races',
                    { referrer: 'https://www.harnessnation.com/' }
                );
            } finally {
                fetchSpy.mockRestore();
            }
        });
    });
});