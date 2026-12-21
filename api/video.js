import config from '~/config';

const { baseUrl } = config;

/** 获取已上传视频列表（回看） */
export function listVideos() {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${baseUrl}/api/videos`,
      method: 'GET',
      success(res) {
        if (res.statusCode === 200 && res.data && res.data.code === 200) {
          resolve(res.data);
        } else {
          reject(res.data || res);
        }
      },
      fail: reject,
    });
  });
}

/** 获取单条视频信息，播放地址见 data.playUrl */
export function getVideo(id) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${baseUrl}/api/videos/${id}`,
      method: 'GET',
      success(res) {
        if (res.statusCode === 200 && res.data && res.data.code === 200) {
          resolve(res.data);
        } else {
          reject(res.data || res);
        }
      },
      fail: reject,
    });
  });
}
