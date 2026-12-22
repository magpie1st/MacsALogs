/* OPIc 전체 음원 ZIP. fflate 0.8.2 (MIT), MP3는 재압축하지 않는다.
   ZIP 안은 MyOpicStory/ 하나, 그 바로 아래에 모든 MP3(하위 폴더 없음).
   파일 이름은 사이트 음원 이름(NN-제목.mp3). 같은 이름이 둘 이상이면(대소문자 무시) 그 묶음은 모두
   주제 이름을 앞에 붙이고(<주제>-NN-제목.mp3), 그래도 겹치면 -2, -3 … 을 붙인다 — 덮어쓰지 않는다. */
(function () {
  'use strict';
  var FOLDER = 'MyOpicStory/';

  function clean(text) {
    return String(text || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/^[-. ]+|[-. ]+$/g, '');
  }

  function entries(data) {
    var list = [];
    data.topics.forEach(function (topic) {
      topic.stories.forEach(function (story) { list.push({ topic: topic, story: story }); });
    });
    return list;
  }

  function checkPath(path, seen) {
    if (typeof path !== 'string' || !path || path[0] === '/' || path.split('/').some(function (part) { return !part || part === '.' || part === '..'; }) || Object.prototype.hasOwnProperty.call(seen, path)) {
      throw new Error('음원 경로가 올바르지 않거나 중복됩니다');
    }
    seen[path] = true;
  }

  // 이야기 순서대로 ZIP 안 파일 이름(MyOpicStory/ 뒤)을 정한다
  function names(data) {
    var list = entries(data), seen = Object.create(null), counts = Object.create(null), used = Object.create(null);
    var bases = list.map(function (item) {
      checkPath(item.story.audio, seen);
      var base = clean(item.story.audio.split('/').pop()) || 'audio.mp3';
      counts[base.toLowerCase()] = (counts[base.toLowerCase()] || 0) + 1;
      return base;
    });
    bases.forEach(function (base) { if (counts[base.toLowerCase()] === 1) used[base.toLowerCase()] = true; });
    return list.map(function (item, i) {
      var base = bases[i];
      if (counts[base.toLowerCase()] === 1) return base;
      var prefix = clean(item.topic.slug || item.topic.topic) || 'topic';
      var dot = base.lastIndexOf('.');
      var stem = prefix + '-' + (dot > 0 ? base.slice(0, dot) : base), ext = dot > 0 ? base.slice(dot) : '';
      var name = stem + ext;
      for (var k = 2; used[name.toLowerCase()]; k++) name = stem + '-' + k + ext;
      used[name.toLowerCase()] = true;
      return name;
    });
  }

  window.OPIcZip = async function (data, onProgress) {
    var list = entries(data);
    if (!list.length) throw new Error('음원이 없습니다');
    var fileNames = names(data);
    var files = Object.create(null);
    for (var i = 0; i < list.length; i++) {
      var path = list[i].story.audio;
      var response = await fetch(LS.url(path));
      if (!response.ok) throw new Error('음원을 불러오지 못했습니다: ' + path + ' (HTTP ' + response.status + ')');
      var bytes = new Uint8Array(await response.arrayBuffer());
      if (!bytes.length) throw new Error('빈 음원입니다: ' + path);
      var key = FOLDER + fileNames[i];
      if (Object.prototype.hasOwnProperty.call(files, key)) throw new Error('ZIP 파일 이름이 겹칩니다: ' + key);
      files[key] = bytes;
      onProgress(i + 1, list.length);
    }
    return new Blob([fflate.zipSync(files, { level: 0 })], { type: 'application/zip' });
  };
  window.OPIcZip.names = names;
  window.OPIcZip.folder = FOLDER;
})();
