import type { CHARACTERS, MAP_POINT_TYPES, ROOM_TYPES } from './constants';

export type Character = (typeof CHARACTERS)[number];
export type MapPointType = (typeof MAP_POINT_TYPES)[number];
export type RoomType = (typeof ROOM_TYPES)[number];
