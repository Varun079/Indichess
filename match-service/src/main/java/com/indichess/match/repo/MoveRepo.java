package com.indichess.match.repo;

import com.indichess.match.model.Move;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MoveRepo extends JpaRepository<Move, Long> {
}
