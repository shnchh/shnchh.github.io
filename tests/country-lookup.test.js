const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { findCountryAtPoint } = require('../rare_birds_assets/country-lookup.js');

const assets = path.join(__dirname, '..', 'rare_birds_assets');
const boundaries = JSON.parse(fs.readFileSync(path.join(assets, 'country-boundaries.geojson'))).features;

test('finds the country containing the point, including across a nearby border', () => {
    assert.equal(findCountryAtPoint(boundaries, 1.3521, 103.8198).code, 'SG');
    assert.equal(findCountryAtPoint(boundaries, 1.4927, 103.7414).code, 'MY');
    assert.equal(findCountryAtPoint(boundaries, 25.033, 121.5654).code, 'TW');
    assert.equal(findCountryAtPoint(boundaries, 48.8566, 2.3522).code, 'FR');
    assert.equal(findCountryAtPoint(boundaries, 1.3521, 463.8198).code, 'SG');
    assert.equal(findCountryAtPoint(boundaries, 0, -140), null);
});

test('excludes holes and handles multipolygons', () => {
    const square = (a, b) => [[a, a], [b, a], [b, b], [a, b], [a, a]];
    const features = [{
        properties: { code: 'SG', name: 'Singapore' },
        geometry: { type: 'MultiPolygon', coordinates: [[square(0, 10), square(2, 4)], [square(20, 30)]] }
    }];
    assert.equal(findCountryAtPoint(features, 1, 1).code, 'SG');
    assert.equal(findCountryAtPoint(features, 3, 3), null);
    assert.equal(findCountryAtPoint(features, 25, 25).code, 'SG');
});

function createSearch(fetch) {
    const source = fs.readFileSync(path.join(assets, 'rare-birds.js'), 'utf8');
    const section = source.slice(source.indexOf('        let countryBoundariesPromise;'), source.indexOf('        // Select a region/country'));
    const elements = {
        'hotspots-location-info': { textContent: '' },
        'hotspots-list': { innerHTML: '', querySelectorAll: () => [] }
    };
    const context = {
        fetch, findCountryAtPoint, console: { error() {}, warn() {} }, Promise,
        getApiKey: () => 'test-key',
        getRegionCode: () => 'JP',
        showHotspotsModal: () => {},
        escapeHtml: value => String(value),
        document: { getElementById: id => elements[id] }
    };
    vm.runInNewContext(section, context);
    return { search: context.fetchNearbyHotspots, elements };
}

test('shows only the clicked country and keeps hotspots ordered within the 25 km search', async () => {
    const urls = [];
    const { search, elements } = createSearch(async url => {
        urls.push(url);
        return {
            ok: true,
            json: async () => url.includes('ebird.org') ? [
                { locId: 'far', locName: 'Far', countryCode: 'SG', lat: 1.4, lng: 103.8198 },
                { locId: 'near', locName: 'Near', countryCode: 'SG', lat: 1.36, lng: 103.8198 },
                { locId: 'inside', locName: 'Inside', countryCode: 'SG', lat: 1.576, lng: 103.8198 },
                { locId: 'outside', locName: 'Outside', countryCode: 'SG', lat: 1.578, lng: 103.8198 }
            ] : { features: boundaries }
        };
    });
    await search('1.352100', '103.819800');
    const html = elements['hotspots-list'].innerHTML;
    assert.match(urls[0], /dist=25/);
    assert.match(html, /Singapore/);
    assert.doesNotMatch(html, /Japan|Malaysia/);
    assert.match(html, /Inside/);
    assert.doesNotMatch(html, /Outside/);
    assert.ok(html.indexOf('Near</div>') < html.indexOf('Far</div>'));
    assert.match(elements['hotspots-location-info'].textContent, /Found 3 hotspots within 25km/);
});

test('still shows the country when there are no hotspots or the hotspot request fails', async () => {
    for (const fail of [false, true]) {
        const { search, elements } = createSearch(async url => {
            if (url.includes('ebird.org') && fail) throw new Error('network error');
            return { ok: true, json: async () => url.includes('ebird.org') ? [] : { features: boundaries } };
        });
        await search('1.352100', '103.819800');
        assert.match(elements['hotspots-list'].innerHTML, /Singapore/);
        assert.match(elements['hotspots-list'].innerHTML, fail ? /Failed to fetch hotspots/ : /No hotspots found/);
    }
});

test('still shows hotspots when country boundaries cannot be loaded', async () => {
    const { search, elements } = createSearch(async url => {
        if (!url.includes('ebird.org')) throw new Error('boundary data unavailable');
        return { ok: true, json: async () => [
            { locId: 'near', locName: 'Near', countryCode: 'SG', lat: 1.36, lng: 103.8198 }
        ] };
    });
    await search('1.352100', '103.819800');
    assert.match(elements['hotspots-list'].innerHTML, /Could not load country boundaries/);
    assert.match(elements['hotspots-list'].innerHTML, /Near/);
});

test('an earlier map click cannot replace a newer search result', async () => {
    let finishFirst;
    const { search, elements } = createSearch(url => {
        if (!url.includes('ebird.org')) return Promise.resolve({ ok: true, json: async () => ({ features: boundaries }) });
        if (url.includes('lat=1.352100')) {
            return new Promise(resolve => { finishFirst = resolve; });
        }
        return Promise.resolve({ ok: true, json: async () => [] });
    });
    const first = search('1.352100', '103.819800');
    await search('1.492700', '103.741400');
    finishFirst({ ok: true, json: async () => [] });
    await first;
    assert.match(elements['hotspots-list'].innerHTML, /Malaysia/);
    assert.doesNotMatch(elements['hotspots-list'].innerHTML, /Singapore/);
});
