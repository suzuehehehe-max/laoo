import daiCuongBenhLao from './dai-cuong-benh-lao.json';
import laoSoNhiem from './lao-so-nhiem.json';
import laoPhoiChung from './lao-phoi-chung.json';
import dieuTriLao from './dieu-tri-lao.json';
import laoMangBung from './lao-mang-bung.json';
import laoKeVaLaoCapTinhKhac from './lao-ke-va-lao-cap-tinh-khac.json';
import laoMangNao from './lao-mang-nao.json';
import laoMangPhoi from './lao-mang-phoi.json';
import laoHach from './lao-hach.json';
import chuongTrinhChongLaoQuocGia from './chuong-trinh-chong-lao-quoc-gia.json';
import tranKhiMangPhoiVaHoRaMau from './tran-khi-mang-phoi-va-ho-ra-mau.json';
import tranKhiMangPhoiVaHoRaMauTinhHuong from './tran-khi-mang-phoi-va-ho-ra-mau-tinh-huong.json';

import ungThuDaDay from './ung-thu-da-day.json';
import bienChungLoetDaDayTaTrang from './bien-chung-loet-da-day-ta-trang.json';
import chanThuongVaVetThuongBung from './chan-thuong-va-vet-thuong-bung.json';
import viemTuiMat from './viem-tui-mat.json';
import viemRuotThuaCap from './viem-ruot-thua-cap.json';
import tacRuotCoHoc from './tac-ruot-co-hoc.json';
import ungThuQuanhBongVater from './ung-thu-quanh-bong-vater.json';
import soiOngMatChu from './soi-ong-mat-chu.json';
import ungThuThucQuan from './ung-thu-thuc-quan.json';
import ungThuGanNguyenPhat from './ung-thu-gan-nguyen-phat.json';
import ungThuDaiTrucTrang from './ung-thu-dai-truc-trang.json';
import thoatViBenDui from './thoat-vi-ben-dui.json';
import apXeHauMonTrucTrangVaRoHauMon from './ap-xe-hau-mon-truc-trang-va-ro-hau-mon.json';
import benhTriVaNutHauMon from './benh-tri-va-nut-hau-mon.json';

import gayThanXuongCanhTay from './gay-than-xuong-canh-tay.json';
import gayXuongVungKhuyu from './gay-xuong-vung-khuyu.json';
import gayXuongVungCangTay from './gay-xuong-vung-cang-tay.json';
import gayXuongChau from './gay-xuong-chau.json';
import gayCoXuongDui from './gay-co-xuong-dui.json';
import gayThanXuongDui from './gay-than-xuong-dui.json';
import gayThanXuongCangChan from './gay-than-xuong-cang-chan.json';
import gayXuongVungCoBanChan from './gay-xuong-vung-co-ban-chan.json';
import daiCuongGayXuong from './dai-cuong-gay-xuong.json';
import bienChungGayXuong from './bien-chung-gay-xuong.json';
import gayKhopVai from './gay-khop-vai.json';
import gayXuongVungCoBanTay from './gay-xuong-vung-co-ban-tay.json';
import vetThuongBanTayVaNhiemKhuanBanTay from './vet-thuong-ban-tay-va-nhiem-khuan-ban-tay.json';
import viemXuong from './viem-xuong.json';
import daiCuongBuouXuong from './dai-cuong-buou-xuong.json';

import daiCuongUTuy from './dai-cuong-u-tuy.json';
import thoatViDiaDem from './thoat-vi-dia-dem.json';
import vetThuongSoNao from './vet-thuong-so-nao.json';
import chanThuongCotSong from './chan-thuong-cot-song.json';
import diDangDuongTietNieu from './di-dang-duong-tiet-nieu.json';
import chanThuongThanKin from './chan-thuong-than-kin.json';
import ungThuTuyenTienLiet from './ung-thu-tuyen-tien-liet.json';
import tangSinhLanhTinhTuyenTienLiet from './tang-sinh-lanh-tinh-tuyen-tien-liet.json';
import chanThuongNieuDao from './chan-thuong-nieu-dao.json';
import soiTietNieu from './soi-tiet-nieu.json';
import uNao from './u-nao.json';
import uThan from './u-than.json';
import voBangQuang from './vo-bang-quang.json';
import chanThuongDayThanKinhNgoaiBien from './chan-thuong-day-than-kinh-ngoai-bien.json';
import chanThuongSoNao from './chan-thuong-so-nao.json';

/**
 * Registry of all medical quiz datasets in the application.
 * To add a new quiz extracted from raw_pdfs/, import its JSON file above
 * and append it to QUIZ_SETS below — it will automatically appear in the
 * Subject -> Lesson menu grouped by `category`.
 */
export const QUIZ_SETS = [
  // Môn: Lao
  daiCuongBenhLao,
  laoSoNhiem,
  laoPhoiChung,
  dieuTriLao,
  laoMangBung,
  laoKeVaLaoCapTinhKhac,
  laoMangNao,
  laoMangPhoi,
  laoHach,
  chuongTrinhChongLaoQuocGia,
  tranKhiMangPhoiVaHoRaMau,
  tranKhiMangPhoiVaHoRaMauTinhHuong,

  // Môn: Ngoại bệnh lý I
  ungThuDaDay,
  bienChungLoetDaDayTaTrang,
  chanThuongVaVetThuongBung,
  viemTuiMat,
  viemRuotThuaCap,
  tacRuotCoHoc,
  ungThuQuanhBongVater,
  soiOngMatChu,
  ungThuThucQuan,
  ungThuGanNguyenPhat,
  ungThuDaiTrucTrang,
  thoatViBenDui,
  apXeHauMonTrucTrangVaRoHauMon,
  benhTriVaNutHauMon,

  // Môn: Ngoại bệnh lý II
  daiCuongGayXuong,
  bienChungGayXuong,
  gayKhopVai,
  gayThanXuongCanhTay,
  gayXuongVungKhuyu,
  gayXuongVungCangTay,
  gayXuongVungCoBanTay,
  vetThuongBanTayVaNhiemKhuanBanTay,
  gayXuongChau,
  gayCoXuongDui,
  gayThanXuongDui,
  gayThanXuongCangChan,
  gayXuongVungCoBanChan,
  viemXuong,
  daiCuongBuouXuong,

  // Môn: Ngoại bệnh lý III
  daiCuongUTuy,
  thoatViDiaDem,
  vetThuongSoNao,
  chanThuongSoNao,
  chanThuongCotSong,
  uNao,
  chanThuongDayThanKinhNgoaiBien,
  diDangDuongTietNieu,
  chanThuongThanKin,
  uThan,
  voBangQuang,
  chanThuongNieuDao,
  soiTietNieu,
  tangSinhLanhTinhTuyenTienLiet,
  ungThuTuyenTienLiet,
];

/**
 * Lookup a quiz set by its unique id.
 * @param {string} id
 */
export function getQuizById(id) {
  return QUIZ_SETS.find((quiz) => quiz.id === id) || QUIZ_SETS[0] || null;
}

/**
 * Group registered quizzes by subject (`category`) preserving insertion order.
 * @returns {Array<{ category: string, lessons: Array }>}
 */
export function getQuizzesByCategory() {
  const groups = new Map();
  for (const quiz of QUIZ_SETS) {
    const cat = quiz.category || 'Chung';
    if (!groups.has(cat)) {
      groups.set(cat, []);
    }
    groups.get(cat).push(quiz);
  }
  return Array.from(groups.entries()).map(([category, lessons]) => ({
    category,
    lessons,
  }));
}

export default QUIZ_SETS;
