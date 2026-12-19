/* OPIc 전체 음원 ZIP. fflate 0.8.2 (MIT), MP3는 재압축하지 않는다. */
(function () {
  'use strict';
  window.OPIcZip = async function (data, onProgress) {
    var stories = [];
    data.topics.forEach(function (topic) { topic.stories.forEach(function (story) { stories.push(story); }); });
    if (!stories.length) throw new Error('음원이 없습니다');
    var files = Object.create(null);
    for (var i = 0; i < stories.length; i++) {
      var path = stories[i].audio;
      if (typeof path !== 'string' || !path || path[0] === '/' || path.split('/').some(function (part) { return !part || part === '.' || part === '..'; }) || Object.prototype.hasOwnProperty.call(files, path)) {
        throw new Error('음원 경로가 올바르지 않거나 중복됩니다');
      }
      var response = await fetch(LS.url(path));
      if (!response.ok) throw new Error('음원을 불러오지 못했습니다: ' + path + ' (HTTP ' + response.status + ')');
      var bytes = new Uint8Array(await response.arrayBuffer());
      if (!bytes.length) throw new Error('빈 음원입니다: ' + path);
      files[path] = bytes;
      onProgress(i + 1, stories.length);
    }
    return new Blob([fflate.zipSync(files, { level: 0 })], { type: 'application/zip' });
  };
})();
