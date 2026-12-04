-- 신고 첨부 사진. 사진 자체는 텔레그램에만 있고 여기엔 텔레그램 file_id만 남긴다
-- NULL = 사진 없음, 'pending' = 보내는 중, 'unsent' = 텔레그램으로 못 보냄(사진 없어짐), 그 밖 = file_id
ALTER TABLE reports ADD COLUMN photo TEXT;
