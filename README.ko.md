# next-hydration

[![npm version](https://img.shields.io/npm/v/next-hydration.svg)](https://www.npmjs.com/package/next-hydration)
[![CI](https://github.com/umsungjun/next-hydration/actions/workflows/ci.yml/badge.svg)](https://github.com/umsungjun/next-hydration/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/next-hydration.svg)](LICENSE)

[English](README.md) | [한국어](README.ko.md)

**운영 중인 Next.js 앱에서 `Minified React error #418`을 일으킨 요소를 찾아 줍니다.**

운영 환경의 React는 하이드레이션이 실패했다는 사실만 알려 주고 위치는 알려 주지 않습니다.

```
Uncaught Error: Minified React error #418; visit https://react.dev/errors/418?args[]=text&args[]=
```

`next-hydration`을 넣으면 아래 내용도 함께 나옵니다.

```
[next-hydration] Hydration mismatch at html > body > main > section > p > time
  server: 12:00:00 AM
  client: 9:00:00 AM
```

화면에서 바로 볼 수도 있습니다.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/umsungjun/next-hydration/main/docs/panel-dark.png">
  <img src="https://raw.githubusercontent.com/umsungjun/next-hydration/main/docs/panel-light.png" width="860" alt="요소의 경로와 서버가 보낸 로그인 링크, 브라우저가 그린 버튼을 보여 주는 패널">
</picture>

**[실제 예제](https://umsungjun.github.io/next-hydration/)**: 첫 화면이 일부러 하이드레이션에 실패하고, 패키지가 찾아낸 결과를 보여 줍니다.

크기는 약 2 kB(min+brotli)이고 의존성이 없습니다. App Router와 Pages Router에서 모두 동작하며 Next.js 15.3, React 19 이상이 필요합니다.

## 설치

```bash
npm install next-hydration
```

`app` 또는 `pages` 폴더 옆에 파일을 하나 추가합니다. Next.js가 하이드레이션보다 먼저 실행합니다.

```ts
// instrumentation-client.ts
import { watchHydration } from 'next-hydration';

watchHydration();
```

Sentry 등을 쓰느라 이 파일이 이미 있으면 그 안에 호출만 추가하세요.

### 실제 방문자의 오류 모으기

기본 설정에서는 결과가 방문자의 콘솔에 남아서 직접 볼 수 없습니다. 서버나 오류 수집 도구로 보내세요.

```ts
watchHydration({
  onMismatch: ({ path, kind, exact }) => {
    const page = location.pathname;
    navigator.sendBeacon(
      '/api/hydration',
      JSON.stringify({ page, path, kind, exact })
    );
  },
});
```

`server`와 `client`에는 페이지의 글자가 들어 있어서 예제에서는 뺐습니다. 주소나 요소의 `id`에 개인정보가 들어 있다면 `page`와 `path`에서도 지우세요.

### 화면에 패널로 보기

스테이징과 미리보기 배포에서 쓰기 좋습니다. 별도 파일이라 불러오지 않으면 용량이 늘지 않습니다.

```ts
import { watchHydration } from 'next-hydration';
import { showOverlay } from 'next-hydration/overlay';

watchHydration({ onMismatch: showOverlay });
```

## 알려 주는 내용

| 항목     | 뜻                                                                                                                          |
| -------- | --------------------------------------------------------------------------------------------------------------------------- |
| `kind`   | 글자만 다르면 `text`, 노드가 없거나 더 있거나 다르면 `html`                                                                 |
| `path`   | 서버가 보낸 요소의 CSS 경로. 서버가 그 자리에 아무것도 보내지 않았으면 부모의 경로. 오류는 났지만 위치를 못 찾았으면 `null` |
| `server` | 서버가 보낸 값 또는 `null`. 300자까지 남깁니다                                                                              |
| `client` | 브라우저가 그린 값 또는 `null`. 요소는 `<ul>...</ul>`처럼 줄여서 적고 300자까지 남깁니다                                    |
| `exact`  | React의 하이드레이션 상태에서 읽지 못하고 HTML을 비교해 찾았으면 `false`                                                    |

`watchHydration`은 감시를 멈추는 함수를 돌려줍니다.

요소를 찾은 뒤에는 [418 오류 안내서(영어)](https://umsungjun.github.io/next-hydration/react-error-418/)에서 원인별 해결 방법을 볼 수 있습니다. 시간대, `window` 확인, Cloudflare 이메일 보호, Safari 전화번호, 브라우저 확장 프로그램, 잘못된 태그 중첩을 다룹니다.

## 언제 쓰나요

`next dev`에서 오류를 재현할 수 있으면 그쪽을 쓰세요. React가 컴포넌트 이름까지 포함해 차이를 모두 보여 줍니다.

이 패키지는 실제 방문자에게만 나는 오류를 위한 것입니다. 시간대나 언어가 다르거나, CDN이 HTML을 바꾸거나, 확장 프로그램이 끼어들거나, 오래된 캐시가 남은 경우가 여기에 듭니다.

이미 Sentry 세션 리플레이를 쓴다면 거기서 제공하는 하이드레이션 비교부터 확인하세요. Sentry 문서에는 [운영 환경에서 비교 결과가 비어 있을 수 있다](https://docs.sentry.io/product/issues/issue-details/replay-issues/hydration-error/)고 적혀 있습니다.

## 동작 방식

React는 처음 다른 곳을 만나면 멈추고 서버 HTML을 지운 뒤 다시 그립니다. 지워진 노드에는 실패한 시도의 상태와 React가 기대한 값이 남아 있습니다. `next-hydration`은 `MutationObserver`로 그 노드를 붙잡아 React가 멈춘 자리를 찾고 두 값을 읽습니다.

앞뒤 HTML을 단순히 비교하면 `useSyncExternalStore`처럼 브라우저에서 값이 바뀌는 정상 컴포넌트까지 목록에 섞입니다. React의 상태를 직접 읽으면 그런 일이 없습니다. 비교 결과는 [실험 기록(영어)](docs/experiment.md)에 있습니다.

**비용:** 5,000행 목록 뒤에 있는 원인을 찾는 데 약 10 ms가 걸립니다. 오류가 나서 React가 페이지를 다시 그린 뒤에 한 번만 드는 시간입니다. 문제가 없을 때는 노드를 추가하거나 지울 때마다 약 0.2 µs가 듭니다.

## 한계

- `className` 같은 속성 차이는 알려 주지 않습니다. 운영 환경의 React가 오류를 내지 않기 때문입니다.
- React는 페이지나 Suspense 경계마다 처음 다른 곳에서 멈춥니다. 하나를 고치면 다음 것이 나타납니다.
- 컴포넌트 이름은 알려 주지 않고 요소만 알려 줍니다. 운영 빌드에서는 컴포넌트 이름이 줄어들어 있습니다.
- React 내부 값(`__reactFiber$`)을 읽기 때문에 React가 바뀌면 깨질 수 있습니다. 그때도 `path: null`로 오류 사실은 알려 줍니다. 매주 최신 Next.js와 canary에서 테스트를 돌립니다.
- `next dev`에서는 아무것도 보고하지 않습니다. React가 이미 차이를 보여 줍니다.
- `reportError`가 없는 브라우저(Chrome 95, Firefox 93, Safari 15.4 이전)에서는 보고하지 못합니다. 그런 브라우저에서는 Next.js가 오류를 콘솔에만 남기기 때문입니다.

## 개인정보

이 패키지는 어디에도 데이터를 보내지 않습니다. 네트워크 코드, 의존성, 설치 스크립트가 없습니다. 다만 기본 설정은 페이지의 글자를 방문자의 콘솔에 남기고, Sentry처럼 콘솔을 기록하는 도구는 그 내용을 함께 가져갑니다. 원하지 않으면 `onMismatch`를 직접 지정하세요.

## 라이선스

MIT
